import { useStore, addDays, fmt } from '../store';
import { STATUS, OSMU_CHAINS, DAYS } from '../types';
import { isToday } from '../utils';
import { toast } from './Toast';

export function CalendarView() {
  const { weekStart, channels, visibleCh, items, moveItem } = useStore();

  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const visibleItems = items.filter(it => dates.some(d => fmt(d) === it.date));
  const done = visibleItems.filter(it => it.status === 'done').length;
  const ready = visibleItems.filter(it => it.status === 'ready').length;
  const inProd = visibleItems.length - done - ready;

  function openDetail(id: string) {
    useStore.getState().updateItem(id, {}); // trigger re-render to get latest
    const item = useStore.getState().items.find(i => i.id === id);
    if (!item) return;
    window._detailId = id;
    document.getElementById('modal-detail')?.classList.add('on');
    renderDetail(id);
  }

  function renderDetail(id: string) {
    const event = new CustomEvent('open-detail', { detail: { id } });
    window.dispatchEvent(event);
  }

  function handleDragStart(e: React.DragEvent, itemId: string) {
    e.dataTransfer.setData('itemId', itemId);
  }

  function handleDragOver(e: React.DragEvent, cell: HTMLElement) {
    e.preventDefault();
    cell.classList.add('drag-over');
  }

  function handleDragLeave(e: React.DragEvent, cell: HTMLElement) {
    cell.classList.remove('drag-over');
  }

  function handleDrop(e: React.DragEvent, date: Date, chId: number) {
    e.preventDefault();
    (e.currentTarget as HTMLElement).classList.remove('drag-over');
    const id = e.dataTransfer.getData('itemId');
    if (id) {
      moveItem(id, fmt(date), chId);
      toast('OP MOVED');
    }
  }

  function openAdd(date: string, chId: number) {
    const dateEl = document.getElementById('m-date') as HTMLInputElement;
    const chEl = document.getElementById('m-channel') as HTMLSelectElement;
    if (dateEl) dateEl.value = date;
    if (chEl) chEl.value = String(chId);
    document.getElementById('modal-add')?.classList.add('on');
  }

  return (
    <div className="view on" id="view-cal" style={{ display: 'flex' }}>
      {/* API Banner */}
      <ApiBanner />
      
      {/* Stat Strip */}
      <div className="stat-strip">
        {[
          { label: 'TOTAL OPS', val: visibleItems.length, sub: 'THIS WEEK' },
          { label: 'PUBLISHED', val: done, sub: 'LIVE' },
          { label: 'READY', val: ready, sub: 'QUEUED' },
          { label: 'IN PROD', val: inProd, sub: 'ACTIVE' },
        ].map(s => (
          <div key={s.label} className="stat-cell">
            <div className="sc-label">{s.label}</div>
            <div className="sc-val">{s.val}</div>
            <div className="sc-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="cal-scroll">
        {/* Calendar Head */}
        <div className="cal-head" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
          {dates.map((d, i) => (
            <div key={i} className={`cal-dh ${isToday(d) ? 'today' : ''}`}>
              <span>{DAYS[i]}</span>
              <span className="day-num">{d.getDate()}</span>
            </div>
          ))}
        </div>

        {/* Calendar Body */}
        {channels.filter(ch => visibleCh.has(ch.id)).map(ch => (
          <div key={ch.id} className="cal-row" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
            {dates.map((d, di) => {
              const dayItems = items.filter(it => it.date === fmt(d) && it.channel === ch.id);
              return (
                <div
                  key={di}
                  className={`cal-cell ${isToday(d) ? 'today' : ''}`}
                  onDragOver={e => { e.preventDefault(); (e.currentTarget as HTMLElement).classList.add('drag-over'); }}
                  onDragLeave={e => (e.currentTarget as HTMLElement).classList.remove('drag-over')}
                  onDrop={e => handleDrop(e, d, ch.id)}
                >
                  <div className="ch-lbl" style={{ color: ch.hex }}>{ch.name}</div>
                  {dayItems.map(it => {
                    const sm = STATUS[it.status] || STATUS.plan;
                    return (
                      <div
                        key={it.id}
                        className="ev"
                        style={{ borderLeftColor: ch.hex, color: ch.hex }}
                        draggable
                        onDragStart={e => handleDragStart(e, it.id)}
                        onClick={() => openDetail(it.id)}
                      >
                        <span style={{ position: 'absolute', inset: 0, background: ch.hex, opacity: .1, pointerEvents: 'none' }}></span>
                        <div className="ev-title">
                          <span className="ev-dot" style={{ background: sm.dot }}></span>
                          {it.title}
                        </div>
                        <div className="ev-meta">{it.time} · {sm.short}{it.ytId ? ' · YT↗' : ''}</div>
                        {it.osmu !== 'longform' && (
                          <div className="ev-badge">{OSMU_CHAINS[it.osmu || 'longform'].length}CH{it.osmuGenerated ? ' ✓' : ''}</div>
                        )}
                      </div>
                    );
                  })}
                  <button
                    className="add-btn"
                    onClick={() => openAdd(fmt(d), ch.id)}
                  >+</button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function ApiBanner() {
  const { claudeConnected, claudeProvider, ytConnected, apiOnline } = useStore();
  const pills = [
    { label: claudeConnected ? (claudeProvider === 'replit' ? 'CLAUDE (REPLIT)' : 'CLAUDE API') : 'CLAUDE API', ok: claudeConnected },
    { label: 'YOUTUBE DATA', ok: ytConnected },
    { label: 'DB SERVER', ok: apiOnline },
    { label: 'LOCAL STORAGE', ok: true },
  ];
  const allConnected = claudeConnected && apiOnline;
  return (
    <div className="api-banner">
      {pills.map(p => (
        <div key={p.label} className={`api-pill ${p.ok ? 'ok' : 'ng'}`}>
          {p.ok ? '●' : '○'} {p.label}
        </div>
      ))}
      {allConnected ? (
        <span style={{ fontSize: 8, letterSpacing: '1.5px', color: 'var(--ch5)', marginLeft: 8 }}>
          // ✓ ALL SYSTEMS OPERATIONAL
        </span>
      ) : !claudeConnected ? (
        <span style={{ fontSize: 8, letterSpacing: '1.5px', color: 'var(--ch3)', marginLeft: 8 }}>
          // ⚙ CONFIGURE API KEYS TO ENABLE LIVE FEATURES
        </span>
      ) : null}
    </div>
  );
}

declare global {
  interface Window {
    _detailId: string;
  }
}
