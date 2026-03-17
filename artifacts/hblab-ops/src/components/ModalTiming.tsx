import { useState } from 'react';
import { useStore } from '../store';
import { DAYS, DAYS_KO, HOURS } from '../types';
import { toast } from './Toast';

const NICHES = ['경제·금융','범죄·미스터리','역사·다큐','군사·전쟁','부동산','테크·AI','럭셔리·부자','유명인 전기','AI 음악','AI 자동화'];

async function callClaude(claudeKey: string, system: string, user: string, maxTokens = 800, webSearch = false): Promise<any> {
  if (!claudeKey) throw new Error('NO CLAUDE API KEY — OPEN SETTINGS');
  const body: any = { model: 'claude-sonnet-4-20250514', max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] };
  if (webSearch) body.tools = [{ type: 'web_search_20250305', name: 'web_search' }];
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': claudeKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify(body),
  });
  if (!r.ok) { const e = await r.text(); throw new Error(r.status + ': ' + e.slice(0, 100)); }
  const d = await r.json();
  const txt = d.content.find((b: any) => b.type === 'text')?.text || '';
  return JSON.parse(txt.replace(/```json|```/g, '').trim());
}

export function ModalTiming() {
  const { claudeKey } = useStore();
  const [niche, setNiche] = useState(NICHES[0]);
  const [loading, setLoading] = useState(false);
  const [timingData, setTimingData] = useState<any>(null);
  const [selSlot, setSelSlot] = useState<string | null>(null);
  const [insight, setInsight] = useState('// Run Claude analysis to load timing intelligence.');

  function close() {
    document.getElementById('modal-timing')?.classList.remove('on');
  }

  async function analyze() {
    setLoading(true);
    try {
      const data = await callClaude(
        claudeKey,
        'YouTube analytics expert. JSON only.',
        `Korean YouTube niche: "${niche}"\nReturn optimal upload schedule as JSON:\n{"weekly_schedule":{"월":{"07:00":65,"12:00":72,"18:00":95,"21:00":88},"화":{"07:00":60,"12:00":70,"18:00":92,"21:00":85},...for all 7 days},"insight":"2-3 sentence Korean audience analysis","osmu_strategy":"Multi-platform timing strategy"}`,
        1200,
        true
      );
      setTimingData(data);
      setInsight(data.insight || '// Analysis complete.');
      toast('TIMING ANALYSIS COMPLETE');
    } catch (e: any) { toast('CLAUDE ERROR: ' + e.message?.slice(0, 50)); }
    setLoading(false);
  }

  function applySlot() {
    if (!selSlot) { toast('SELECT A SLOT FIRST'); return; }
    const [, hour] = selSlot.split('-');
    const timeEl = document.getElementById('m-time') as HTMLInputElement;
    if (timeEl) timeEl.value = hour;
    close();
    toast('TIMING SLOT APPLIED: ' + hour);
  }

  function getSlotClass(day: string, hour: string): string {
    if (!timingData?.weekly_schedule) return '';
    const score = timingData.weekly_schedule[day]?.[hour] || 0;
    if (score >= 88) return 'best';
    if (score >= 65) return 'good';
    return '';
  }

  function getScore(day: string, hour: string): number {
    return timingData?.weekly_schedule?.[day]?.[hour] || 0;
  }

  return (
    <div className="modal-bg" id="modal-timing">
      <div className="modal" style={{ width: 540 }}>
        <div className="mh">
          <span className="mt">TIMING INTEL</span>
          <button className="mc-btn" onClick={close}>✕</button>
        </div>
        <div className="mb">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'end', marginBottom: 14 }}>
            <div className="field" style={{ margin: 0 }}>
              <span className="f-label">Niche Target</span>
              <select value={niche} onChange={e => setNiche(e.target.value)}>
                {NICHES.map(n => <option key={n}>{n}</option>)}
              </select>
            </div>
            <button className="btn-inline" onClick={analyze} style={{ padding: '8px 14px' }} disabled={loading}>
              {loading && <span className="sp"></span>} RUN ANALYSIS
            </button>
          </div>
          <div style={{ fontSize: 8, letterSpacing: '1.5px', color: 'var(--muted)', marginBottom: 8 }}>// UPLOAD HEATMAP — CLICK TO SELECT</div>
          <div className="tg-wrap">
            {DAYS.map(d => <div key={d} className="tg-hdr">{d}</div>)}
          </div>
          <div className="tg-wrap" style={{ marginTop: 3 }}>
            {HOURS.map(hour => (
              DAYS_KO.map(day => {
                const key = `${day}-${hour}`;
                const cls = getSlotClass(day, hour);
                const score = getScore(day, hour);
                const isSel = selSlot === key;
                return (
                  <div
                    key={key}
                    className={`tg-slot ${cls} ${isSel ? 'sel' : ''}`}
                    onClick={() => setSelSlot(key)}
                  >
                    <div className="tg-slot-hour">{hour}</div>
                    <div className="tg-slot-stars">{score >= 88 ? '★★' : score >= 65 ? '★' : ''}</div>
                  </div>
                );
              })
            ))}
          </div>
          <div style={{ marginTop: 14, padding: 12, background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, fontSize: 9, color: 'var(--text)', lineHeight: 1.8, letterSpacing: '.3px' }}>
            <span style={{ color: 'var(--muted)' }}>// </span>{insight}
          </div>
          {timingData?.osmu_strategy && (
            <div style={{ marginTop: 8, fontSize: 8, color: 'var(--muted)', letterSpacing: 1, lineHeight: 2 }}>
              {timingData.osmu_strategy}
            </div>
          )}
        </div>
        <div className="mf">
          <button className="btn-primary" style={{ margin: 0 }} onClick={applySlot}>APPLY SELECTED SLOT</button>
          <button className="btn-sec" style={{ width: 'auto', padding: '8px 18px', margin: 0 }} onClick={close}>CLOSE</button>
        </div>
      </div>
    </div>
  );
}
