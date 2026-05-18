/**
 * In-memory job tracker. Persistence isn't part of the MVP — a render is a
 * short-lived background task and the frontend polls status by jobId.
 */

import type { ScenePlan } from "./claude";

export type JobStatus =
  | "planning"
  | "generating_images"
  | "assembling"
  | "done"
  | "failed";

export interface JobScene {
  index: number;
  caption: string;
  prompt: string;
  durationSec: number;
  imageUrl?: string;
  mode?: "real" | "mock";
}

export interface Job {
  id: string;
  status: JobStatus;
  createdAt: number;
  updatedAt: number;
  topic: string;
  plan?: ScenePlan;
  scenes: JobScene[];
  videoUrl?: string;
  error?: string;
  progress: { current: number; total: number; phase: string };
}

const jobs = new Map<string, Job>();

export function createJob(topic: string): Job {
  const id = "job_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const now = Date.now();
  const job: Job = {
    id,
    status: "planning",
    createdAt: now,
    updatedAt: now,
    topic,
    scenes: [],
    progress: { current: 0, total: 0, phase: "planning" },
  };
  jobs.set(id, job);
  return job;
}

export function getJob(id: string): Job | undefined {
  return jobs.get(id);
}

export function updateJob(id: string, patch: Partial<Job>): Job | undefined {
  const job = jobs.get(id);
  if (!job) return undefined;
  Object.assign(job, patch, { updatedAt: Date.now() });
  return job;
}

export function listJobs(): Job[] {
  return [...jobs.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
}
