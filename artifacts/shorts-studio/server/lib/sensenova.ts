/**
 * Thin HTTP client for the local sensenova-server FastAPI service.
 */

import * as fs from "node:fs";

export interface SensenovaResult {
  mode: "real" | "mock";
  width: number;
  height: number;
  savedTo: string;
}

export interface SensenovaHealth {
  ok: boolean;
  mode: string;
  model_id: string;
  load_error: string | null;
}

const DEFAULT_SENSENOVA_URL = "http://127.0.0.1:8090";

function sensenovaUrl(): string {
  return process.env["SENSENOVA_URL"] || DEFAULT_SENSENOVA_URL;
}

export async function checkSensenova(): Promise<SensenovaHealth | null> {
  try {
    const r = await fetch(`${sensenovaUrl()}/healthz`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!r.ok) return null;
    return (await r.json()) as SensenovaHealth;
  } catch {
    return null;
  }
}

interface GenerateOpts {
  prompt: string;
  width?: number;
  height?: number;
  seed?: number | undefined;
  savePath: string;
}

export async function generateImage(opts: GenerateOpts): Promise<SensenovaResult> {
  const body = {
    prompt: opts.prompt,
    width: opts.width ?? 1080,
    height: opts.height ?? 1920,
    seed: opts.seed,
    return_format: "base64" as const,
  };

  const r = await fetch(`${sensenovaUrl()}/v1/images/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(180_000),
  });

  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`sensenova ${r.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await r.json()) as {
    mode: "real" | "mock";
    width: number;
    height: number;
    image_base64: string;
  };

  fs.writeFileSync(opts.savePath, Buffer.from(data.image_base64, "base64"));
  return {
    mode: data.mode,
    width: data.width,
    height: data.height,
    savedTo: opts.savePath,
  };
}
