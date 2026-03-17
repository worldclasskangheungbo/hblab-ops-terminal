import { useStore } from '../store';
import { STATUS, OSMU_CHAINS } from '../types';

export function OsmuView() {
  const { items, channels } = useStore();
  const osmuItems = items.filter(it => it.osmu !== 'longform');

  function openOsmuGen(id: string) {
    const event = new CustomEvent('open-osmu-gen', { detail: { id } });
    window.dispatchEvent(event);
  }

  return (
    <div className="view" id="view-osmu" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="mh" style={{ flexShrink: 0, borderBottom: '1px solid var(--wire)' }}>
        <div className="mt">OSMU OPS CHAIN</div>
        <div style={{ fontSize: 8, letterSpacing: '1.5px', color: 'var(--muted)' }}>LONGFORM → SHORTS · REELS · THREADS</div>
      </div>
      <div className="osmu-wrap">
        {osmuItems.length === 0 ? (
          <div style={{ textAlign: 'center', opacity: .2, padding: 60 }}>
            <div style={{ fontFamily: 'var(--head)', fontSize: 60, letterSpacing: 6, color: 'var(--muted)' }}>NO OSMU OPS</div>
            <div style={{ fontSize: 8, letterSpacing: 2, color: 'var(--muted)', marginTop: 10 }}>ADD CONTENT WITH SHORTS OR FULL OSMU</div>
          </div>
        ) : osmuItems.map(it => {
          const ch = channels[it.channel] || channels[0];
          const sm = STATUS[it.status];
          const chains = OSMU_CHAINS[it.osmu || 'shorts'];
          return (
            <div key={it.id} className="osmu-item anim-in" style={{ borderLeft: `3px solid ${ch.hex}` }}>
              <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: ch.hex, boxShadow: `0 0 8px ${ch.hex}88` }}></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--head)', fontSize: 14, letterSpacing: 2, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</span>
                <span style={{ fontSize: 8, padding: '2px 8px', borderRadius: 1, background: ch.hex + '18', color: ch.hex, border: `1px solid ${ch.hex}44`, letterSpacing: '1.5px' }}>{ch.name.toUpperCase()}</span>
                <span style={{ fontSize: 8, padding: '2px 8px', borderRadius: 1, background: sm.dot + '18', color: sm.dot, border: `1px solid ${sm.dot}44`, letterSpacing: '1.5px' }}>{sm.short}</span>
                <span style={{ fontSize: 8, color: 'var(--muted)', letterSpacing: 1 }}>{it.date}</span>
              </div>
              <div className="osmu-chain">
                {chains.map((c, i) => (
                  <div key={c} style={{ display: 'contents' }}>
                    {i > 0 && <span className="osmu-arrow">→</span>}
                    <div className={`osmu-node ${it.osmuGenerated ? 'done' : ''}`}>
                      {it.osmuGenerated ? '✓ ' : '○ '}{c}
                    </div>
                  </div>
                ))}
                <button className="btn-inline" style={{ marginLeft: 10, fontSize: 8 }} onClick={() => openOsmuGen(it.id)}>
                  {it.osmuGenerated ? '↻ REGEN' : '✨ GEN'}
                </button>
              </div>
              <div className="osmu-progress">
                <div className="osmu-progress-fill" style={{ width: it.osmuGenerated ? '100%' : '0%' }}></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
