import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { STATUS, OSMU_CHAINS, DEFAULT_CHECKLIST, type ChecklistItem } from '../types';
import { toast } from './Toast';
import { generateScript, generateThumbnailPrompt } from '../claudeApi';

export function ModalDetail() {
  const { items, channels, updateItem, deleteItem } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scriptLoading, setScriptLoading] = useState(false);
  const [scriptData, setScriptData] = useState<any>(null);
  const [thumbLoading, setThumbLoading] = useState(false);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [thumbPromptData, setThumbPromptData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'script' | 'thumb'>('info');
  const [duration, setDuration] = useState('10-15분');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newCheckItem, setNewCheckItem] = useState('');

  const item = selectedId ? items.find(i => i.id === selectedId) : null;
  const ch = item ? (channels[item.channel] || channels[0]) : null;
  const sm = item ? STATUS[item.status] : null;

  useEffect(() => {
    function handler(e: Event) {
      const { id } = (e as CustomEvent).detail;
      setSelectedId(id);
      setActiveTab('info');
      setScriptData(null);
      setThumbUrl(null);
      setThumbPromptData(null);
      setNewCheckItem('');
      const it = useStore.getState().items.find(i => i.id === id);
      if (it?.generatedScript) {
        try { setScriptData(JSON.parse(it.generatedScript)); } catch {}
      }
      if (it?.thumbnailUrl) setThumbUrl(it.thumbnailUrl);
      setChecklist(it?.checklist || [...DEFAULT_CHECKLIST]);
      document.getElementById('modal-detail')?.classList.add('on');
    }
    window.addEventListener('open-detail', handler);
    return () => window.removeEventListener('open-detail', handler);
  }, []);

  function close() {
    document.getElementById('modal-detail')?.classList.remove('on');
  }

  function changeStatus(s: string) {
    if (!selectedId) return;
    updateItem(selectedId, { status: s });
    close();
    toast('STATUS → ' + STATUS[s].label);
  }

  function handleDelete() {
    if (!selectedId) return;
    deleteItem(selectedId);
    close();
    toast('OP DELETED');
  }

  function toggleCheck(ckId: string) {
    const updated = checklist.map(c => c.id === ckId ? { ...c, done: !c.done } : c);
    setChecklist(updated);
    if (selectedId) updateItem(selectedId, { checklist: updated });
  }

  function addCheckItem() {
    if (!newCheckItem.trim()) return;
    const newItem: ChecklistItem = {
      id: 'ck_' + Date.now().toString(36),
      text: newCheckItem.trim(),
      done: false,
    };
    const updated = [...checklist, newItem];
    setChecklist(updated);
    setNewCheckItem('');
    if (selectedId) updateItem(selectedId, { checklist: updated });
  }

  function removeCheckItem(ckId: string) {
    const updated = checklist.filter(c => c.id !== ckId);
    setChecklist(updated);
    if (selectedId) updateItem(selectedId, { checklist: updated });
  }

  function initDefaultChecklist() {
    const updated = [...DEFAULT_CHECKLIST];
    setChecklist(updated);
    if (selectedId) updateItem(selectedId, { checklist: updated });
    toast('CHECKLIST INITIALIZED');
  }

  const checkProgress = checklist.length > 0
    ? Math.round((checklist.filter(c => c.done).length / checklist.length) * 100)
    : 0;

  function openYtSchedule() {
    if (!item) return;
    const titleEl = document.getElementById('sch-title') as HTMLInputElement;
    const dateEl = document.getElementById('sch-date') as HTMLInputElement;
    const timeEl = document.getElementById('sch-time') as HTMLInputElement;
    const vidEl = document.getElementById('sch-video-id') as HTMLInputElement;
    const logEl = document.getElementById('sch-log');
    if (titleEl) titleEl.value = item.title;
    if (dateEl) dateEl.value = item.date;
    if (timeEl) timeEl.value = item.time;
    if (vidEl) vidEl.value = item.ytId || '';
    if (logEl) { logEl.innerHTML = ''; logEl.style.display = 'none'; }
    document.getElementById('modal-yt-schedule')?.classList.add('on');
    window._ytScheduleItemId = selectedId!;
  }

  function openOsmuGen() {
    if (!selectedId) return;
    window.dispatchEvent(new CustomEvent('open-osmu-gen', { detail: { id: selectedId } }));
  }

  function copyText(txt: string) {
    navigator.clipboard?.writeText(txt.trim()).then(() => toast('COPIED'));
  }

  async function handleGenerateScript() {
    if (!item) return;
    setScriptLoading(true);
    try {
      const niche = channels[item.channel]?.name || '';
      const data = await generateScript(item.title, niche, duration);
      setScriptData(data);
      updateItem(item.id, { generatedScript: JSON.stringify(data) });
      toast('SCRIPT GENERATED');
    } catch (e: any) {
      toast('SCRIPT ERROR: ' + e.message?.slice(0, 50));
    }
    setScriptLoading(false);
  }

  async function handleGenerateThumbnail() {
    if (!item) return;
    setThumbLoading(true);
    try {
      const niche = channels[item.channel]?.name || '';
      const promptData = await generateThumbnailPrompt(item.title, niche);
      setThumbPromptData(promptData);
      toast('THUMBNAIL PROMPT READY...');
      const r = await fetch('/api/thumbnail/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: item.id, prompt: promptData.prompt }),
      });
      if (!r.ok) throw new Error('Thumbnail generation failed');
      const result = await r.json();
      setThumbUrl(result.url);
      updateItem(item.id, { thumbnailUrl: result.url });
      toast('THUMBNAIL GENERATED');
    } catch (e: any) {
      toast('THUMB ERROR: ' + e.message?.slice(0, 50));
    }
    setThumbLoading(false);
  }

  if (!item || !ch || !sm) {
    return <div className="modal-bg" id="modal-detail"></div>;
  }

  const nxt = sm.next;

  return (
    <div className="modal-bg" id="modal-detail">
      <div className="modal" style={{ width: 580, maxHeight: '85vh' }}>
        <div className="mh">
          <span className="mt">{item.title.slice(0, 30).toUpperCase()}</span>
          <button className="mc-btn" onClick={close}>✕</button>
        </div>

        <div className="detail-tabs">
          {([
            { key: 'info', label: 'INFO' },
            { key: 'script', label: 'SCRIPT' },
            { key: 'thumb', label: 'THUMBNAIL' },
          ] as const).map(t => (
            <button
              key={t.key}
              className={`detail-tab ${activeTab === t.key ? 'on' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >{t.label}{t.key === 'script' && scriptData ? ' ✓' : ''}{t.key === 'thumb' && thumbUrl ? ' ✓' : ''}</button>
          ))}
        </div>

        <div className="mb" style={{ overflowY: 'auto', maxHeight: '55vh' }}>
          {activeTab === 'info' && (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                <span style={{ fontSize: 8, padding: '3px 10px', borderRadius: 1, background: ch.hex + '18', color: ch.hex, border: `1px solid ${ch.hex}44`, letterSpacing: 2 }}>{ch.name.toUpperCase()}</span>
                <span style={{ fontSize: 8, padding: '3px 10px', borderRadius: 1, background: sm.dot + '18', color: sm.dot, border: `1px solid ${sm.dot}44`, letterSpacing: 2 }}>{sm.label}</span>
                <span style={{ fontSize: 8, padding: '3px 10px', borderRadius: 1, background: 'var(--plate)', color: 'var(--muted)', border: '1px solid var(--wire)', letterSpacing: 1 }}>{item.date} {item.time}</span>
                {item.ytId && (
                  <a href={`https://youtu.be/${item.ytId}`} target="_blank" rel="noreferrer" style={{ fontSize: 8, padding: '3px 10px', borderRadius: 1, background: 'rgba(255,56,96,.1)', color: 'var(--hot)', border: '1px solid rgba(255,56,96,.3)', letterSpacing: 2, textDecoration: 'none' }}>YT ↗</a>
                )}
              </div>

              {item.memo && (
                <div style={{ background: 'var(--plate)', border: '1px solid var(--wire)', padding: 9, fontSize: 9, color: 'var(--muted)', marginBottom: 12, borderRadius: 1, letterSpacing: '.3px', borderLeft: '2px solid var(--wire2)' }}>
                  <span style={{ color: 'var(--wire2)' }}>// </span>{item.memo}
                </div>
              )}

              <div style={{ background: 'var(--plate)', border: '1px solid var(--wire)', padding: 10, marginBottom: 12, borderRadius: 1 }}>
                <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginBottom: 8 }}>// OSMU CHAIN ({OSMU_CHAINS[item.osmu || 'longform'].length} STAGES)</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                  {OSMU_CHAINS[item.osmu || 'longform'].map((c, i) => (
                    <div key={c} style={{ display: 'contents' }}>
                      {i > 0 && <span style={{ color: 'var(--wire2)', fontSize: 9 }}>→</span>}
                      <span style={{ fontSize: 8, padding: '3px 10px', borderRadius: 1, background: 'var(--panel)', border: '1px solid var(--wire2)', color: 'var(--text)', letterSpacing: 1 }}>{c}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="checklist-section" style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)' }}>// CHECKLIST ({checklist.filter(c => c.done).length}/{checklist.length})</div>
                  <div style={{ fontSize: 9, color: checkProgress === 100 ? 'var(--acid)' : 'var(--ice)', fontFamily: 'var(--mono)', letterSpacing: 1 }}>{checkProgress}%</div>
                </div>
                <div className="progress-bar-wrap" style={{ marginBottom: 10 }}>
                  <div className="progress-bar" style={{
                    width: `${checkProgress}%`,
                    background: checkProgress === 100
                      ? 'linear-gradient(90deg, var(--acid), #00ff88)'
                      : 'linear-gradient(90deg, var(--ice), #00d4ff)',
                    boxShadow: checkProgress === 100 ? '0 0 12px var(--acid)' : '0 0 8px var(--ice)',
                  }}></div>
                </div>

                {checklist.length === 0 ? (
                  <button className="btn-sec" style={{ width: '100%', marginBottom: 6 }} onClick={initDefaultChecklist}>INIT DEFAULT CHECKLIST</button>
                ) : (
                  <div className="ck-list">
                    {checklist.map(ck => (
                      <div key={ck.id} className={`ck-item ${ck.done ? 'done' : ''}`}>
                        <button className="ck-toggle" onClick={() => toggleCheck(ck.id)}>
                          {ck.done ? '✓' : '○'}
                        </button>
                        <span className="ck-text">{ck.text}</span>
                        <button className="ck-remove" onClick={() => removeCheckItem(ck.id)}>✕</button>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  <input
                    type="text"
                    value={newCheckItem}
                    onChange={e => setNewCheckItem(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addCheckItem()}
                    placeholder="+ ADD TASK..."
                    style={{ flex: 1, fontSize: 9, padding: '5px 8px' }}
                  />
                  <button className="btn-inline" style={{ padding: '5px 10px', fontSize: 8 }} onClick={addCheckItem}>ADD</button>
                </div>
              </div>

              {thumbUrl && (
                <div style={{ marginBottom: 12, borderRadius: 1, overflow: 'hidden', border: '1px solid var(--wire)' }}>
                  <img src={thumbUrl} alt="Thumbnail" style={{ width: '100%', display: 'block' }} />
                </div>
              )}

              <div>
                <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginBottom: 8 }}>// CHANGE STATUS</div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {Object.entries(STATUS).map(([key, s]) => (
                    <button
                      key={key}
                      onClick={() => changeStatus(key)}
                      style={{
                        fontSize: 8, padding: '5px 11px', borderRadius: 1,
                        border: `1px solid ${item.status === key ? s.dot + 'aa' : 'var(--wire)'}`,
                        background: item.status === key ? s.dot + '18' : 'none',
                        color: item.status === key ? s.dot : 'var(--muted)',
                        cursor: 'pointer', fontFamily: 'var(--mono)', letterSpacing: '1.5px', transition: 'all .15s', textTransform: 'uppercase',
                      }}
                    >{s.short}</button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'script' && (
            <div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'end', marginBottom: 14 }}>
                <div className="field" style={{ margin: 0, flex: 1 }}>
                  <span className="f-label">Duration Target</span>
                  <select value={duration} onChange={e => setDuration(e.target.value)} style={{ fontSize: 9 }}>
                    <option value="5-7분">5-7분 (숏폼)</option>
                    <option value="10-15분">10-15분 (표준)</option>
                    <option value="20-30분">20-30분 (딥다이브)</option>
                  </select>
                </div>
                <button className="btn-inline" onClick={handleGenerateScript} disabled={scriptLoading} style={{ padding: '8px 14px', whiteSpace: 'nowrap' }}>
                  {scriptLoading && <span className="sp"></span>} {scriptData ? 'REGENERATE' : 'GENERATE SCRIPT'}
                </button>
              </div>

              {scriptData ? (
                <div className="script-output">
                  <ScriptSection label="HOOK (오프닝 5초)" content={scriptData.hook} onCopy={copyText} accent="var(--hot)" />
                  <ScriptSection label="INTRO" content={scriptData.intro} onCopy={copyText} accent="var(--ice)" />
                  {scriptData.sections?.map((sec: any, i: number) => (
                    <div key={i} style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--ch2)', marginBottom: 5 }}>// SECTION {i + 1}: {sec.title}</div>
                      <div className="copy-box" style={{ marginBottom: 4 }}>
                        {sec.content}
                        <button className="copy-btn" onClick={() => copyText(sec.content)}>COPY</button>
                      </div>
                      {sec.visual_note && (
                        <div style={{ fontSize: 8, color: 'var(--muted)', padding: '4px 8px', background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, letterSpacing: '.3px' }}>
                          visual: {sec.visual_note}
                        </div>
                      )}
                    </div>
                  ))}
                  <ScriptSection label="CLIMAX" content={scriptData.climax} onCopy={copyText} accent="var(--ch3)" />
                  <ScriptSection label="OUTRO + CTA" content={scriptData.outro} onCopy={copyText} accent="var(--ch4)" />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                    {scriptData.estimated_duration && <InfoBadge label="LENGTH" value={scriptData.estimated_duration} />}
                    {scriptData.tone && <InfoBadge label="TONE" value={scriptData.tone} />}
                    {scriptData.target_audience && <InfoBadge label="TARGET" value={scriptData.target_audience} />}
                  </div>
                  <button className="btn-sec" style={{ margin: '14px 0 0', width: '100%', fontSize: 8, letterSpacing: '1.5px' }}
                    onClick={() => {
                      const full = [
                        `[HOOK]\n${scriptData.hook}`,
                        `\n[INTRO]\n${scriptData.intro}`,
                        ...(scriptData.sections?.map((s: any, i: number) =>
                          `\n[${i + 1}. ${s.title}]\n${s.content}${s.visual_note ? `\n(visual: ${s.visual_note})` : ''}`
                        ) || []),
                        `\n[CLIMAX]\n${scriptData.climax}`,
                        `\n[OUTRO]\n${scriptData.outro}`,
                      ].join('\n');
                      copyText(full);
                    }}
                  >COPY FULL SCRIPT</button>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--muted)', fontSize: 9, letterSpacing: 1 }}>
                  // GENERATE SCRIPT TO START WRITING
                </div>
              )}
            </div>
          )}

          {activeTab === 'thumb' && (
            <div>
              <button className="btn-inline" onClick={handleGenerateThumbnail} disabled={thumbLoading} style={{ padding: '8px 14px', marginBottom: 14, width: '100%' }}>
                {thumbLoading && <span className="sp"></span>} {thumbUrl ? 'REGENERATE THUMBNAIL' : 'GENERATE AI THUMBNAIL'}
              </button>
              {thumbUrl && (
                <div style={{ borderRadius: 1, overflow: 'hidden', border: '1px solid var(--wire)', marginBottom: 12 }}>
                  <img src={thumbUrl} alt="Generated Thumbnail" style={{ width: '100%', display: 'block' }} />
                </div>
              )}
              {thumbPromptData && (
                <div style={{ marginTop: 8 }}>
                  {thumbPromptData.style_description && (
                    <div style={{ fontSize: 9, color: 'var(--text)', marginBottom: 8, padding: '8px 10px', background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, lineHeight: 1.8 }}>
                      <span style={{ color: 'var(--muted)', fontSize: 8, letterSpacing: 2 }}>// STYLE: </span>{thumbPromptData.style_description}
                    </div>
                  )}
                  {thumbPromptData.color_palette && (
                    <div style={{ fontSize: 9, color: 'var(--text)', padding: '8px 10px', background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, lineHeight: 1.8 }}>
                      <span style={{ color: 'var(--muted)', fontSize: 8, letterSpacing: 2 }}>// COLORS: </span>{thumbPromptData.color_palette}
                    </div>
                  )}
                </div>
              )}
              {!thumbUrl && !thumbLoading && (
                <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--muted)', fontSize: 9, letterSpacing: 1 }}>
                  // AI WILL GENERATE A CLICK-WORTHY THUMBNAIL
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mf">
          {nxt ? (
            <button className="btn-primary" style={{ margin: 0, flex: 1, fontSize: 12, letterSpacing: 2 }} onClick={() => changeStatus(nxt)}>→ {STATUS[nxt].label}</button>
          ) : <div style={{ flex: 1 }}></div>}
          <button className="btn-sec" style={{ width: 'auto', padding: '8px 12px', margin: 0, fontSize: 8, letterSpacing: '1.5px' }} onClick={openYtSchedule}>YT SCHED</button>
          {item.osmu !== 'longform' && (
            <button className="btn-sec" style={{ width: 'auto', padding: '8px 12px', margin: 0, fontSize: 8, letterSpacing: '1.5px' }} onClick={openOsmuGen}>OSMU</button>
          )}
          <button className="btn-sec danger" style={{ width: 'auto', padding: '8px 12px', margin: 0, fontSize: 8, letterSpacing: '1.5px' }} onClick={handleDelete}>DEL</button>
        </div>
      </div>
    </div>
  );
}

function ScriptSection({ label, content, onCopy, accent }: { label: string; content: string; onCopy: (t: string) => void; accent: string }) {
  if (!content) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 8, letterSpacing: 2, color: accent, marginBottom: 5 }}>// {label}</div>
      <div className="copy-box">
        {content}
        <button className="copy-btn" onClick={() => onCopy(content)}>COPY</button>
      </div>
    </div>
  );
}

function InfoBadge({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ fontSize: 8, padding: '4px 10px', background: 'var(--plate)', border: '1px solid var(--wire)', borderRadius: 1, color: 'var(--muted)', letterSpacing: '.5px' }}>
      <span style={{ color: 'var(--wire2)', marginRight: 6 }}>{label}:</span>
      <span style={{ color: 'var(--text)' }}>{value}</span>
    </div>
  );
}

declare global {
  interface Window {
    _ytScheduleItemId: string;
  }
}
