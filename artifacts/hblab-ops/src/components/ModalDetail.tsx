import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { STATUS, OSMU_CHAINS } from '../types';
import { toast } from './Toast';

export function ModalDetail() {
  const { items, channels, updateItem, deleteItem } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const item = selectedId ? items.find(i => i.id === selectedId) : null;
  const ch = item ? (channels[item.channel] || channels[0]) : null;
  const sm = item ? STATUS[item.status] : null;

  useEffect(() => {
    function handler(e: Event) {
      const { id } = (e as CustomEvent).detail;
      setSelectedId(id);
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
    const event = new CustomEvent('open-osmu-gen', { detail: { id: selectedId } });
    window.dispatchEvent(event);
  }

  if (!item || !ch || !sm) {
    return <div className="modal-bg" id="modal-detail"></div>;
  }

  const nxt = sm.next;

  return (
    <div className="modal-bg" id="modal-detail">
      <div className="modal">
        <div className="mh">
          <span className="mt">{item.title.slice(0, 30).toUpperCase()}</span>
          <button className="mc-btn" onClick={close}>✕</button>
        </div>
        <div className="mb">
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

declare global {
  interface Window {
    _ytScheduleItemId: string;
  }
}
