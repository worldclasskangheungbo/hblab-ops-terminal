export interface Scene {
  caption: string;
  image_prompt: string;
  duration_sec: number;
}

export interface ScenePlan {
  title: string;
  hook: string;
  scenes: Scene[];
  cta: string;
  total_duration_sec: number;
  visual_style: string;
}

export interface JobScene {
  index: number;
  caption: string;
  prompt: string;
  durationSec: number;
  imageUrl?: string;
  mode?: "real" | "mock";
}

export type JobStatus =
  | "planning"
  | "generating_images"
  | "assembling"
  | "done"
  | "failed";

export interface Job {
  id: string;
  status: JobStatus;
  topic: string;
  plan?: ScenePlan;
  scenes: JobScene[];
  videoUrl?: string;
  error?: string;
  progress: { current: number; total: number; phase: string };
  createdAt: number;
  updatedAt: number;
}

export interface HealthReport {
  claude: boolean;
  sensenova:
    | { ok: boolean; mode: string; model_id: string; load_error: string | null }
    | null;
  ffmpeg: { ok: boolean; version?: string };
}

async function asJson<T>(r: Response): Promise<T> {
  if (!r.ok) {
    const text = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status}: ${text.slice(0, 200)}`);
  }
  return (await r.json()) as T;
}

export async function fetchHealth(): Promise<HealthReport> {
  return asJson(await fetch("/api/shorts/health"));
}

export async function planShort(input: {
  topic: string;
  niche?: string;
  scriptOverride?: string;
  targetDurationSec?: number;
  language?: "ko" | "en";
  claudeKey?: string;
}): Promise<ScenePlan> {
  const r = await fetch("/api/shorts/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await asJson<{ plan: ScenePlan }>(r);
  return data.plan;
}

export async function renderShort(input: {
  topic: string;
  plan: ScenePlan;
  styleSuffix?: string;
}): Promise<string> {
  const r = await fetch("/api/shorts/render", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await asJson<{ jobId: string }>(r);
  return data.jobId;
}

export async function fetchJob(id: string): Promise<Job> {
  return asJson(await fetch(`/api/shorts/jobs/${id}`));
}
