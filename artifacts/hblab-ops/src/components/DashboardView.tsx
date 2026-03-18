import { useStore } from '../store';
import { STATUS, OSMU_CHAINS, type ChecklistItem } from '../types';

export function DashboardView() {
  const { items, channels } = useStore();

  const statusCounts = Object.entries(STATUS).map(([key, s]) => ({
    key, label: s.label, short: s.short, dot: s.dot,
    count: items.filter(i => i.status === key).length,
  }));

  const totalItems = items.length;

  const channelStats = channels.map(ch => {
    const chItems = items.filter(i => i.channel === ch.id);
    const done = chItems.filter(i => i.status === 'done').length;
    const inProd = chItems.length - done;
    const avgProgress = chItems.length > 0
      ? Math.round(chItems.reduce((sum, it) => sum + getItemProgress(it.checklist, it.status), 0) / chItems.length)
      : 0;
    return { ...ch, total: chItems.length, done, inProd, avgProgress };
  });

  const thisWeek = items.filter(i => {
    const d = new Date(i.date);
    const now = new Date();
    const diff = (d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= -7 && diff <= 7;
  });

  const recentDone = items
    .filter(i => i.status === 'done')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const upcoming = items
    .filter(i => i.status !== 'done' && i.date >= new Date().toISOString().slice(0, 10))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const osmuStats = Object.entries(OSMU_CHAINS).map(([key, chain]) => ({
    key, label: key.toUpperCase(), stages: chain.length,
    count: items.filter(i => (i.osmu || 'longform') === key).length,
  }));

  const withScript = items.filter(i => i.generatedScript).length;
  const withThumb = items.filter(i => i.thumbnailUrl).length;

  return (
    <div className="view" id="view-dash" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'auto' }}>
      <div className="dash-grid">
        <div className="dash-card full">
          <div className="dash-card-head">// PRODUCTION PIPELINE</div>
          <div className="pipe-bar">
            {statusCounts.map(s => (
              <div
                key={s.key}
                className="pipe-seg"
                style={{
                  flex: s.count || 0.3,
                  background: s.dot,
                  boxShadow: `0 0 12px ${s.dot}66`,
                }}
                title={`${s.label}: ${s.count}`}
              >
                <span className="pipe-label">{s.short}</span>
                <span className="pipe-count">{s.count}</span>
              </div>
            ))}
          </div>
          <div className="pipe-legend">
            {statusCounts.map(s => (
              <div key={s.key} className="pipe-leg-item">
                <span className="s-dot" style={{ background: s.dot, boxShadow: `0 0 4px ${s.dot}` }}></span>
                <span>{s.label}</span>
                <span className="pipe-leg-n">{s.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">// OVERVIEW</div>
          <div className="dash-stats">
            <div className="dash-stat">
              <div className="ds-val">{totalItems}</div>
              <div className="ds-label">TOTAL OPS</div>
            </div>
            <div className="dash-stat">
              <div className="ds-val" style={{ color: 'var(--acid)' }}>{items.filter(i => i.status === 'done').length}</div>
              <div className="ds-label">PUBLISHED</div>
            </div>
            <div className="dash-stat">
              <div className="ds-val" style={{ color: 'var(--ice)' }}>{thisWeek.length}</div>
              <div className="ds-label">THIS WEEK</div>
            </div>
            <div className="dash-stat">
              <div className="ds-val" style={{ color: 'var(--ch3)' }}>{withScript}</div>
              <div className="ds-label">W/ SCRIPT</div>
            </div>
            <div className="dash-stat">
              <div className="ds-val" style={{ color: 'var(--hot)' }}>{withThumb}</div>
              <div className="ds-label">W/ THUMB</div>
            </div>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">// OSMU DISTRIBUTION</div>
          <div className="dash-osmu-list">
            {osmuStats.map(o => (
              <div key={o.key} className="dash-osmu-row">
                <span className="dash-osmu-label">{o.label}</span>
                <div className="dash-osmu-bar-wrap">
                  <div className="dash-osmu-bar" style={{ width: `${totalItems ? (o.count / totalItems) * 100 : 0}%` }}></div>
                </div>
                <span className="dash-osmu-count">{o.count}</span>
                <span className="dash-osmu-stages">{o.stages}CH</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card full">
          <div className="dash-card-head">// CHANNEL PERFORMANCE</div>
          <div className="dash-ch-grid">
            {channelStats.map(ch => (
              <div key={ch.id} className="dash-ch-cell" style={{ borderColor: ch.hex + '44' }}>
                <div className="dash-ch-name" style={{ color: ch.hex }}>{ch.name}</div>
                <div className="dash-ch-nums">
                  <span>{ch.total} OPS</span>
                  <span style={{ color: 'var(--acid)' }}>{ch.done} LIVE</span>
                  <span>{ch.inProd} PROD</span>
                </div>
                <div className="progress-bar-wrap" style={{ marginTop: 8 }}>
                  <div className="progress-bar" style={{
                    width: `${ch.avgProgress}%`,
                    background: `linear-gradient(90deg, ${ch.hex}88, ${ch.hex})`,
                    boxShadow: `0 0 8px ${ch.hex}44`,
                  }}></div>
                </div>
                <div style={{ fontSize: 8, color: 'var(--muted)', marginTop: 4, letterSpacing: 1 }}>AVG {ch.avgProgress}%</div>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">// UPCOMING DEADLINES</div>
          <div className="dash-list">
            {upcoming.length === 0 && <div className="dash-empty">NO UPCOMING OPS</div>}
            {upcoming.map(it => {
              const ch = channels[it.channel] || channels[0];
              const sm = STATUS[it.status] || STATUS.plan;
              return (
                <div key={it.id} className="dash-list-item" onClick={() => {
                  window.dispatchEvent(new CustomEvent('open-detail', { detail: { id: it.id } }));
                }}>
                  <span className="s-dot" style={{ background: ch.hex, boxShadow: `0 0 4px ${ch.hex}` }}></span>
                  <span className="dash-list-title">{it.title}</span>
                  <span className="dash-list-date">{it.date}</span>
                  <span className="dash-list-status" style={{ color: sm.dot }}>{sm.short}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-head">// RECENTLY PUBLISHED</div>
          <div className="dash-list">
            {recentDone.length === 0 && <div className="dash-empty">NO PUBLISHED OPS YET</div>}
            {recentDone.map(it => {
              const ch = channels[it.channel] || channels[0];
              return (
                <div key={it.id} className="dash-list-item" onClick={() => {
                  window.dispatchEvent(new CustomEvent('open-detail', { detail: { id: it.id } }));
                }}>
                  <span className="s-dot" style={{ background: ch.hex, boxShadow: `0 0 4px ${ch.hex}` }}></span>
                  <span className="dash-list-title">{it.title}</span>
                  <span className="dash-list-date">{it.date}</span>
                  <span style={{ color: 'var(--acid)', fontSize: 8, letterSpacing: 1 }}>LIVE</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function getItemProgress(checklist?: ChecklistItem[], status?: string): number {
  if (checklist && checklist.length > 0) {
    return Math.round((checklist.filter(c => c.done).length / checklist.length) * 100);
  }
  const statusProgress: Record<string, number> = {
    plan: 10, script: 30, voice: 50, edit: 70, ready: 90, done: 100,
  };
  return statusProgress[status || 'plan'] || 0;
}
