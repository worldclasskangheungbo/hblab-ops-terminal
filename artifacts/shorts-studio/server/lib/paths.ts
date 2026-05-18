import * as path from "node:path";
import * as fs from "node:fs";

export const REPO_ROOT = path.resolve(process.cwd(), "../..");
export const MEDIA_ROOT = path.resolve(REPO_ROOT, "attached_assets/shorts");

export function ensureMediaRoot(): void {
  if (!fs.existsSync(MEDIA_ROOT)) {
    fs.mkdirSync(MEDIA_ROOT, { recursive: true });
  }
}

export function jobDir(jobId: string): string {
  const safe = jobId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safe) throw new Error("invalid jobId");
  const dir = path.join(MEDIA_ROOT, safe);
  if (!dir.startsWith(MEDIA_ROOT)) throw new Error("path traversal");
  return dir;
}
