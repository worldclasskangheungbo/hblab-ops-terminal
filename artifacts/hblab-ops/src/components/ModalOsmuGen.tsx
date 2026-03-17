import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { toast } from './Toast';

async function callClaude(claudeKey: string, system: string, user: string, maxTokens = 900): Promise<any> {
  if (!claudeKey) throw new Error('NO CLAUDE API KEY — OPEN SETTINGS');
  const body = { model: 'claude-sonnet-4-20250514', max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] };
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

export function ModalOsmuGen() {
  const { items, channels, claudeKey, updateItem } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<Array<{ msg: string; cls: string }>>([]);
  const [results, setResults] = useState<any>(null);

  const item = selectedId ? items.find(i => i.id === selectedId) : null;

  useEffect(() => {
    function handler(e: Event) {
      const { id } = (e as CustomEvent).detail;
      setSelectedId(id);
      setResults(null);
      setLogs([]);
      document.getElementById('modal-osmu-gen')?.classList.add('on');
    }
    window.addEventListener('open-osmu-gen', handler);
    return () => window.removeEventListener('open-osmu-gen', handler);
  }, []);

  function close() {
    document.getElementById('modal-osmu-gen')?.classList.remove('on');
  }

  function addLog(msg: string, cls: string) {
    setLogs(prev => [...prev, { msg, cls }]);
  }

  function copyText(txt: string) {
    navigator.clipboard?.writeText(txt.trim()).then(() => toast('COPIED TO CLIPBOARD'));
  }

  async function generate() {
    if (!item) return;
    setLoading(true);
    addLog('CLAUDE GENERATING OSMU CHAINS...', 'info');
    try {
      const niche = channels[item.channel]?.name || '';
      const data = await callClaude(
        claudeKey,
        'OSMU content strategist. JSON only.',
        `Video:"${item.title}" Niche:${niche}\nJSON:{"threads_post":"150자 이모지포함","shorts_script":"15초 훅+CTA","ig_caption":"200자","alt_titles":["제목1","제목2","제목3"]}`,
        900
      );
      addLog('GENERATION COMPLETE', 'ok');
      setResults(data);
      if (selectedId) {
        updateItem(selectedId, { osmuGenerated: true });
      }
      toast('OSMU CHAINS READY');
    } catch (e: any) {
      addLog('ERROR: ' + e.message, 'err');
      toast('CLAUDE FAILED');
    }
    setLoading(false);
  }

  return (
    <div className="modal-bg" id="modal-osmu-gen">
      <div className="modal" style={{ width: 520 }}>
        <div className="mh">
          <span className="mt">OSMU GENERATE</span>
          <button className="mc-btn" onClick={close}>✕</button>
        </div>
        <div className="mb">
          {item && (
            <div style={{ fontSize: 11, color: 'var(--text)', marginBottom: 14, padding: '8px 10px', background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, letterSpacing: '.3px' }}>
              {item.title}
            </div>
          )}
          {results && (
            <div>
              {[
                { label: '// THREADS POST', key: 'threads_post' },
                { label: '// SHORTS HOOK SCRIPT', key: 'shorts_script' },
                { label: '// IG REELS CAPTION', key: 'ig_caption' },
              ].map(x => (
                <div key={x.key} style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginBottom: 5 }}>{x.label}</div>
                  <div className="copy-box">
                    {results[x.key] || ''}
                    <button className="copy-btn" onClick={() => copyText(results[x.key] || '')}>COPY</button>
                  </div>
                </div>
              ))}
              {results.alt_titles?.length && (
                <div>
                  <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginBottom: 8 }}>// A/B TITLES</div>
                  {results.alt_titles.map((t: string, i: number) => (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '7px 10px', background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, marginBottom: 4 }}>
                      <span style={{ fontFamily: 'var(--head)', fontSize: 16, color: 'var(--muted)' }}>{i + 1}</span>
                      <span style={{ fontSize: 10, color: 'var(--text)', flex: 1, letterSpacing: '.2px' }}>{t}</span>
                      <button className="copy-btn" style={{ position: 'static' }} onClick={() => copyText(t)}>COPY</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {logs.length > 0 && (
            <div id="osmu-gen-log" className="log-box" style={{ marginTop: 8 }}>
              {logs.map((l, i) => <div key={i} className={`l-${l.cls}`}>{l.msg}</div>)}
            </div>
          )}
        </div>
        <div className="mf">
          <button className="btn-primary" style={{ margin: 0 }} onClick={generate} disabled={loading}>
            {loading && <span className="sp"></span>} GENERATE ALL CHAINS
          </button>
          <button className="btn-sec" style={{ width: 'auto', padding: '8px 18px', margin: 0 }} onClick={close}>CLOSE</button>
        </div>
      </div>
    </div>
  );
}
