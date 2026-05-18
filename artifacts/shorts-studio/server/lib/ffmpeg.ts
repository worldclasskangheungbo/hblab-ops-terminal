/**
 * FFmpeg slideshow assembler.
 *
 * Builds a 1080x1920 (9:16) MP4 from a list of scenes. Each scene gets a
 * subtle Ken-Burns zoom and a burned-in caption. Captions use drawtext
 * with a Korean-capable font when available, otherwise the FFmpeg default.
 */

import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";

export interface SceneInput {
  imagePath: string;
  caption: string;
  durationSec: number;
}

export interface AssembleResult {
  outputPath: string;
  durationSec: number;
}

const KOREAN_FONT_CANDIDATES = [
  "/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc",
  "/usr/share/fonts/truetype/noto/NotoSansKR-Bold.otf",
  "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
];

function findFont(): string | null {
  for (const candidate of KOREAN_FONT_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "’")
    .replace(/%/g, "\\%");
}

export async function assembleSlideshow(
  scenes: SceneInput[],
  outputDir: string,
): Promise<AssembleResult> {
  if (scenes.length === 0) throw new Error("no scenes");

  const width = 1080;
  const height = 1920;
  const fps = 30;
  const font = findFont();
  const outputPath = path.join(outputDir, "short.mp4");

  const inputs: string[] = [];
  for (const scene of scenes) {
    inputs.push("-loop", "1", "-t", scene.durationSec.toFixed(2), "-i", scene.imagePath);
  }

  // Build per-clip filter: scale/pad to 1080x1920, Ken Burns zoompan,
  // then burn caption at the bottom 25%.
  const filterParts: string[] = [];
  scenes.forEach((scene, idx) => {
    const frames = Math.max(1, Math.round(scene.durationSec * fps));
    const captionText = escapeDrawtext(scene.caption);
    const fontArg = font ? `fontfile='${font}':` : "";

    // Scale the image to fill 1080x1920 while preserving aspect, then crop.
    // Then apply zoompan for a slow zoom-in. zoompan needs constant frame
    // count via d=frames, s=output size.
    filterParts.push(
      [
        `[${idx}:v]`,
        `scale=${width * 1.1}:${height * 1.1}:force_original_aspect_ratio=increase,`,
        `crop=${width * 1.1}:${height * 1.1},`,
        `zoompan=z='min(zoom+0.0008,1.18)':d=${frames}:s=${width}x${height}:fps=${fps},`,
        `drawtext=${fontArg}text='${captionText}':fontcolor=white:fontsize=58:`,
        `box=1:boxcolor=black@0.55:boxborderw=24:`,
        `x=(w-text_w)/2:y=h-text_h-220,`,
        `format=yuv420p`,
        `[v${idx}]`,
      ].join(""),
    );
  });

  const concatInputs = scenes.map((_, i) => `[v${i}]`).join("");
  filterParts.push(`${concatInputs}concat=n=${scenes.length}:v=1:a=0[outv]`);

  const args = [
    "-y",
    ...inputs,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "[outv]",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "21",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-r",
    String(fps),
    outputPath,
  ];

  await runFfmpeg(args);

  const total = scenes.reduce((sum, s) => sum + s.durationSec, 0);
  return { outputPath, durationSec: total };
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 50_000) stderr = stderr.slice(-25_000);
    });
    proc.on("error", (err) => {
      reject(new Error(`ffmpeg failed to start: ${err.message}`));
    });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-2000)}`));
    });
  });
}

export async function checkFfmpeg(): Promise<{ ok: boolean; version?: string }> {
  return new Promise((resolve) => {
    const proc = spawn("ffmpeg", ["-version"], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    proc.stdout.on("data", (chunk) => (out += chunk.toString()));
    proc.on("error", () => resolve({ ok: false }));
    proc.on("close", (code) => {
      if (code === 0) {
        const m = out.match(/ffmpeg version (\S+)/);
        resolve({ ok: true, version: m?.[1] });
      } else {
        resolve({ ok: false });
      }
    });
  });
}
