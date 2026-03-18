import { useStore } from './store';

const API = '/api';

export async function checkClaudeStatus(): Promise<{ connected: boolean; provider: string }> {
  try {
    const r = await fetch(`${API}/claude/status`);
    if (!r.ok) return { connected: false, provider: 'none' };
    return r.json();
  } catch {
    return { connected: false, provider: 'none' };
  }
}

export async function generateMeta(title: string, niche: string) {
  const claudeKey = useStore.getState().claudeKey;
  const r = await fetch(`${API}/claude/generate-meta`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, niche, claudeKey }),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({ error: r.statusText }));
    throw new Error(e.error || r.statusText);
  }
  return r.json();
}

export async function timingAnalysis(niche: string) {
  const claudeKey = useStore.getState().claudeKey;
  const r = await fetch(`${API}/claude/timing-analysis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ niche, claudeKey }),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({ error: r.statusText }));
    throw new Error(e.error || r.statusText);
  }
  return r.json();
}

export async function generateScript(title: string, niche: string, duration?: string) {
  const claudeKey = useStore.getState().claudeKey;
  const r = await fetch(`${API}/claude/generate-script`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, niche, duration, claudeKey }),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({ error: r.statusText }));
    throw new Error(e.error || r.statusText);
  }
  return r.json();
}

export async function generateThumbnailPrompt(title: string, niche: string) {
  const claudeKey = useStore.getState().claudeKey;
  const r = await fetch(`${API}/claude/generate-thumbnail-prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, niche, claudeKey }),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({ error: r.statusText }));
    throw new Error(e.error || r.statusText);
  }
  return r.json();
}

export async function osmuGenerate(title: string, niche: string) {
  const claudeKey = useStore.getState().claudeKey;
  const r = await fetch(`${API}/claude/osmu-generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, niche, claudeKey }),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({ error: r.statusText }));
    throw new Error(e.error || r.statusText);
  }
  return r.json();
}
