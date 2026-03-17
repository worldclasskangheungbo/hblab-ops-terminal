import { useStore } from '../store';
import { STATUS } from '../types';

export function KanbanView() {
  const { items, channels, visibleCh } = useStore();

  function openDetail(id: string) {
    const event = new CustomEvent('open-detail', { detail: { id } });
    window.dispatchEvent(event);
  }

  function openAddWithStatus(status: string) {
    const el = document.getElementById('m-status') as HTMLSelectElement;
    if (el) el.value = status;
    document.getElementById('modal-add')?.classList.add('on');
  }

  return (
    <div className="view" id="view-kanban" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="kb-scroll">
        <div className="kb-board">
          {Object.entries(STATUS).map(([key, sm]) => {
            const cards = items.filter(it => it.status === key && visibleCh.has(it.channel));
            return (
              <div key={key} className="kb-col">
                <div className="kch">
                  <div className="kct">
                    <span className="s-dot" style={{ background: sm.dot, boxShadow: `0 0 6px ${sm.dot}` }}></span>
                    {sm.label}
                  </div>
                  <div className="kcc" style={{ background: sm.dot, boxShadow: `0 0 8px ${sm.dot}44` }}>{cards.length}</div>
                </div>
                <div className="kb-cards">
                  {cards.map(it => {
                    const ch = channels[it.channel] || channels[0];
                    return (
                      <div key={it.id} className="kc" onClick={() => openDetail(it.id)}>
                        <div className="kc-stripe" style={{ background: ch.hex, boxShadow: `0 0 6px ${ch.hex}66` }}></div>
                        <div className="kc-title">{it.title}</div>
                        <div className="kc-meta">
                          <span className="ktag" style={{ borderColor: ch.hex + '44', color: ch.hex }}>{ch.name.split('·')[0].trim()}</span>
                          <span className="ktag">{it.date}</span>
                          <span className="ktag">{it.time}</span>
                        </div>
                      </div>
                    );
                  })}
                  <div className="kb-add-cell" onClick={() => openAddWithStatus(key)}>+ NEW OP</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
