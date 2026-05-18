import { Router, type IRouter } from "express";
import * as fs from "node:fs";
import * as path from "node:path";
import { z } from "zod";

import { ensureMediaRoot, jobDir, MEDIA_ROOT } from "../lib/paths";
import { planScenes, resolveClaudeConfig } from "../lib/claude";
import { generateImage, checkSensenova } from "../lib/sensenova";
import { assembleSlideshow, checkFfmpeg } from "../lib/ffmpeg";
import {
  createJob,
  getJob,
  listJobs,
  updateJob,
  type Job,
} from "../lib/jobs";

const router: IRouter = Router();

const PlanRequest = z.object({
  topic: z.string().min(2).max(200),
  niche: z.string().max(60).optional(),
  scriptOverride: z.string().max(8000).optional(),
  targetDurationSec: z.number().min(15).max(90).optional(),
  language: z.enum(["ko", "en"]).optional(),
  claudeKey: z.string().min(10).optional(),
});

router.post("/shorts/plan", async (req, res) => {
  const parsed = PlanRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message.slice(0, 200) });
    return;
  }
  const config = resolveClaudeConfig(parsed.data.claudeKey);
  if (!config) {
    res.status(400).json({ error: "Claude API key not configured" });
    return;
  }

  try {
    const plan = await planScenes(config, {
      topic: parsed.data.topic,
      niche: parsed.data.niche,
      scriptOverride: parsed.data.scriptOverride,
      targetDurationSec: parsed.data.targetDurationSec,
      language: parsed.data.language,
    });
    res.json({ plan });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    res.status(500).json({ error: msg.slice(0, 300) });
  }
});

const RenderRequest = z.object({
  topic: z.string().min(2).max(200),
  plan: z.object({
    title: z.string(),
    hook: z.string(),
    cta: z.string(),
    visual_style: z.string(),
    total_duration_sec: z.number(),
    scenes: z
      .array(
        z.object({
          caption: z.string(),
          image_prompt: z.string(),
          duration_sec: z.number(),
        }),
      )
      .min(1)
      .max(12),
  }),
  styleSuffix: z.string().max(200).optional(),
});

router.post("/shorts/render", async (req, res) => {
  const parsed = RenderRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message.slice(0, 200) });
    return;
  }
  ensureMediaRoot();
  const job = createJob(parsed.data.topic);
  updateJob(job.id, {
    status: "generating_images",
    plan: parsed.data.plan,
    scenes: parsed.data.plan.scenes.map((s, i) => ({
      index: i,
      caption: s.caption,
      prompt: s.image_prompt,
      durationSec: s.duration_sec,
    })),
    progress: {
      current: 0,
      total: parsed.data.plan.scenes.length,
      phase: "generating_images",
    },
  });

  // Fire-and-forget background pipeline; client polls /shorts/jobs/:id.
  void runPipeline(job.id, parsed.data.styleSuffix).catch((e) => {
    const msg = e instanceof Error ? e.message : String(e);
    updateJob(job.id, { status: "failed", error: msg.slice(0, 300) });
  });

  res.status(202).json({ jobId: job.id });
});

router.get("/shorts/jobs/:id", (req, res) => {
  const job = getJob(req.params.id);
  if (!job) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(serializeJob(job));
});

router.get("/shorts/jobs", (_req, res) => {
  res.json({ jobs: listJobs().map(serializeJob) });
});

router.get("/shorts/health", async (_req, res) => {
  const [sensenova, ffmpeg] = await Promise.all([checkSensenova(), checkFfmpeg()]);
  const claude = !!resolveClaudeConfig();
  res.json({ claude, sensenova, ffmpeg });
});

const MEDIA_FILE_RE = /^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/;

router.get("/media/shorts/*splat", (req, res) => {
  const splat = (req.params as Record<string, string[]>)["splat"];
  const rel = Array.isArray(splat) ? splat.join("/") : String(splat ?? "");
  if (!MEDIA_FILE_RE.test(rel)) {
    res.status(400).json({ error: "invalid path" });
    return;
  }
  const filePath = path.join(MEDIA_ROOT, rel);
  if (!filePath.startsWith(MEDIA_ROOT) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: "not found" });
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const ct =
    ext === ".mp4"
      ? "video/mp4"
      : ext === ".png"
        ? "image/png"
        : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : "application/octet-stream";
  res.setHeader("Content-Type", ct);
  res.setHeader("Cache-Control", "public, max-age=3600");
  fs.createReadStream(filePath).pipe(res);
});

function serializeJob(job: Job) {
  return {
    id: job.id,
    status: job.status,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    topic: job.topic,
    plan: job.plan,
    scenes: job.scenes,
    videoUrl: job.videoUrl,
    error: job.error,
    progress: job.progress,
  };
}

async function runPipeline(jobId: string, styleSuffix?: string): Promise<void> {
  const job = getJob(jobId);
  if (!job || !job.plan) throw new Error("job missing or planless");

  const dir = jobDir(jobId);
  fs.mkdirSync(dir, { recursive: true });

  for (let i = 0; i < job.scenes.length; i += 1) {
    const scene = job.scenes[i]!;
    const imagePath = path.join(dir, `scene_${i.toString().padStart(2, "0")}.png`);
    const finalPrompt = styleSuffix
      ? `${scene.prompt}, ${styleSuffix}`
      : scene.prompt;
    const result = await generateImage({
      prompt: finalPrompt,
      width: 1080,
      height: 1920,
      savePath: imagePath,
    });
    scene.imageUrl = `/media/shorts/${jobId}/${path.basename(imagePath)}`;
    scene.mode = result.mode;
    updateJob(jobId, {
      scenes: job.scenes,
      progress: { current: i + 1, total: job.scenes.length, phase: "generating_images" },
    });
  }

  updateJob(jobId, {
    status: "assembling",
    progress: { current: 0, total: 1, phase: "assembling" },
  });

  const assembled = await assembleSlideshow(
    job.scenes.map((s) => ({
      imagePath: path.join(dir, `scene_${s.index.toString().padStart(2, "0")}.png`),
      caption: s.caption,
      durationSec: s.durationSec,
    })),
    dir,
  );

  updateJob(jobId, {
    status: "done",
    videoUrl: `/media/shorts/${jobId}/${path.basename(assembled.outputPath)}`,
    progress: { current: 1, total: 1, phase: "done" },
  });
}

export default router;
