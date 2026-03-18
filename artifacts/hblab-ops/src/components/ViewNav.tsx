import { useStore, ViewType, addDays, getMonday } from '../store';
import { fmtLabel } from '../utils';
import { SearchBar } from './SearchBar';

export function ViewNav() {
  const { view, setView, weekStart, setWeekStart, channels, visibleCh, toggleChannel } = useStore();

  function prevWeek() { setWeekStart(addDays(weekStart, -7)); }
  function nextWeek() { setWeekStart(addDays(weekStart, 7)); }

  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const label = fmtLabel(dates[0]).toUpperCase() + ' – ' + fmtLabel(dates[6]).toUpperCase();

  const views: { key: ViewType; label: string }[] = [
    { key: 'dash', label: 'DASHBOARD' },
    { key: 'cal', label: 'CALENDAR' },
    { key: 'kanban', label: 'KANBAN' },
    { key: 'yt', label: 'YT VIDEOS' },
    { key: 'osmu', label: 'OSMU OPS' },
  ];

  return (
    <div className="viewnav">
      {views.map((v, i) => (
        <div key={v.key} style={{ display: 'contents' }}>
          {i > 0 && <div className="vsep">|</div>}
          <div
            className={`vn ${view === v.key ? 'on' : ''}`}
            id={`vn-${v.key}`}
            onClick={() => setView(v.key)}
          >
            {v.label}
          </div>
        </div>
      ))}
      <div className="vsep">|</div>
      <SearchBar />
      <div className="ch-zone">
        {channels.map(ch => (
          <div
            key={ch.id}
            className={`ch-chip ${visibleCh.has(ch.id) ? 'on' : 'off'}`}
            style={{
              borderColor: visibleCh.has(ch.id) ? ch.hex + '66' : ch.hex + '22',
              color: ch.hex,
              boxShadow: visibleCh.has(ch.id) ? `0 0 8px ${ch.hex}22` : undefined,
            }}
            onClick={() => toggleChannel(ch.id)}
          >
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: ch.hex, boxShadow: visibleCh.has(ch.id) ? `0 0 5px ${ch.hex}` : undefined, display: 'inline-block' }}></span>
            {ch.name.split('·')[0].trim().toUpperCase()}
          </div>
        ))}
      </div>
      <div className="week-nav">
        <button className="nav-arr" onClick={prevWeek}>‹</button>
        <span className="week-lbl">{label}</span>
        <button className="nav-arr" onClick={nextWeek}>›</button>
      </div>
    </div>
  );
}
