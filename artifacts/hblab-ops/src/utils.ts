export function esc(s: unknown): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function copyText(txt: string): void {
  navigator.clipboard?.writeText(txt.trim());
}

export function fmtLabel(d: Date): string {
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}

export function isToday(d: Date): boolean {
  return d.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);
}
