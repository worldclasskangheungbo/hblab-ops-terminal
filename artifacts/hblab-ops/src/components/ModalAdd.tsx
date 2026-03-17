import { useState, useEffect } from 'react';
import { useStore, uid } from '../store';
import { toast } from './Toast';
import { GeneratedMeta } from '../types';
import { generateMeta as apiGenerateMeta } from '../claudeApi';

export function ModalAdd() {
  const { channels, claudeKey, addItem, items } = useStore();
  const [title, setTitle] = useState('');
  const [channel, setChannel] = useState(0);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('18:00');
  const [status, setStatus] = useState('plan');
  const [osmu, setOsmu] = useState('longform');
  const [memo, setMemo] = useState('');
  const [metaLoading, setMetaLoading] = useState(false);
  const [generatedMeta, setGeneratedMeta] = useState<GeneratedMeta | null>(null);

  useEffect(() => {
    const el = document.getElementById('modal-add');
    if (!el) return;
    const obs = new MutationObserver(() => {
      if (el.classList.contains('on')) {
        const dateEl = document.getElementById('m-date') as HTMLInputElement;
        const chEl = document.getElementById('m-channel') as HTMLSelectElement;
        const stEl = document.getElementById('m-status') as HTMLSelectElement;
        if (dateEl?.value) setDate(dateEl.value);
        else setDate(new Date().toISOString().slice(0, 10));
        if (chEl?.value) setChannel(parseInt(chEl.value));
        if (stEl?.value) setStatus(stEl.value);
      }
    });
    obs.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  function close() {
    document.getElementById('modal-add')?.classList.remove('on');
    setTitle(''); setMemo(''); setGeneratedMeta(null); setOsmu('longform');
  }

  function save() {
    if (!title.trim()) { toast('TITLE REQUIRED'); return; }
    addItem({ id: uid(), title: title.trim(), channel, date, time, status, osmu, memo, generatedMeta });
    close();
    toast('OP COMMITTED: ' + title.slice(0, 25));
  }

  async function generateMeta() {
    if (!title.trim()) { toast('ENTER TITLE FIRST'); return; }
    setMetaLoading(true);
    try {
      const niche = channels[channel]?.name || '';
      const data = await apiGenerateMeta(title, niche);
      setGeneratedMeta(data);
      toast('META GENERATED');
    } catch (e: any) { toast('CLAUDE ERROR: ' + e.message?.slice(0, 50)); }
    setMetaLoading(false);
  }

  function copyText(txt: string) {
    navigator.clipboard?.writeText(txt.trim()).then(() => toast('COPIED TO CLIPBOARD'));
  }

  return (
    <div className="modal-bg" id="modal-add">
      <div className="modal">
        <div className="mh">
          <span className="mt">NEW CONTENT OP</span>
          <button className="mc-btn" onClick={close}>✕</button>
        </div>
        <div className="mb">
          <div className="field">
            <span className="f-label">Title</span>
            <input type="text" placeholder="영상 주제 또는 제목" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div className="field">
            <span className="f-label">Channel</span>
            <select id="m-channel" value={channel} onChange={e => setChannel(parseInt(e.target.value))}>
              {channels.map((ch, i) => <option key={i} value={i}>CH-0{i + 1} — {ch.name}</option>)}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <span className="f-label">Date</span>
              <input id="m-date" type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="field">
              <span className="f-label">Time</span>
              <input type="time" value={time} onChange={e => setTime(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <span className="f-label">Status</span>
            <select id="m-status" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="plan">기획중</option>
              <option value="script">스크립트 완료</option>
              <option value="voice">녹음중</option>
              <option value="edit">편집중</option>
              <option value="ready">발행 준비</option>
              <option value="done">발행 완료</option>
            </select>
          </div>
          <div className="field">
            <span className="f-label">OSMU Chain</span>
            <div className="seg">
              {[
                { key: 'longform', label: 'LONGFORM' },
                { key: 'shorts', label: '+ THREADS' },
                { key: 'full', label: 'FULL OSMU' },
              ].map(o => (
                <button
                  key={o.key}
                  className={osmu === o.key ? 'on' : ''}
                  onClick={() => setOsmu(o.key)}
                  type="button"
                >{o.label}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="f-label">Memo</span>
            <textarea rows={2} placeholder="메모 (선택)" value={memo} onChange={e => setMemo(e.target.value)} />
          </div>
          <div style={{ background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, padding: 12, marginBottom: 4 }}>
            <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginBottom: 8 }}>// AI META GENERATOR</div>
            <button
              className="btn-sec"
              style={{ margin: 0, fontSize: 8, letterSpacing: '1.5px' }}
              onClick={generateMeta}
              disabled={metaLoading}
            >
              {metaLoading && <span className="sp"></span>} GENERATE DESCRIPTION · TAGS · THREADS
            </button>
            {generatedMeta && (
              <div style={{ marginTop: 10 }}>
                {[
                  { label: '// DESCRIPTION', key: 'description' as const },
                  { label: '// THREADS POST', key: 'threads_post' as const },
                ].map(x => (
                  <div key={x.key} style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginBottom: 5 }}>{x.label}</div>
                    <div className="copy-box">
                      {(generatedMeta as any)[x.key] || ''}
                      <button className="copy-btn" onClick={() => copyText(String((generatedMeta as any)[x.key] || ''))}>COPY</button>
                    </div>
                  </div>
                ))}
                {generatedMeta.tags && (
                  <div>
                    <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginBottom: 5 }}>// TAGS</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {generatedMeta.tags.map((t, i) => (
                        <span key={i} style={{ fontSize: 8, padding: '2px 7px', background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, color: 'var(--muted)', letterSpacing: 1 }}>#{t}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="mf">
          <button className="btn-primary" style={{ margin: 0 }} onClick={save}>COMMIT OP</button>
          <button className="btn-sec" style={{ width: 'auto', padding: '8px 18px', margin: 0 }} onClick={close}>ABORT</button>
        </div>
      </div>
    </div>
  );
}
