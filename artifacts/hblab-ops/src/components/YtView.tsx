import { useStore, uid, fmt } from '../store';
import { toast } from './Toast';

export function YtView() {
  const { ytVideos, items, addItem } = useStore();

  function addToCalendar(ytId: string) {
    const v = ytVideos.find(v => v.id === ytId);
    if (!v) return;
    if (items.some(it => it.ytId === ytId)) { toast('ALREADY IN CALENDAR'); return; }
    const dt = new Date(v.scheduledAt || v.publishedAt);
    addItem({
      id: uid(), title: v.title, channel: 0,
      date: fmt(dt), time: dt.toTimeString().slice(0, 5),
      status: v.scheduledAt ? 'ready' : 'done',
      osmu: 'longform', memo: 'FROM YT', ytId: v.id, ytUrl: v.url
    });
    toast('ADDED TO CALENDAR');
  }

  return (
    <div className="view" id="view-yt" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="mh" style={{ flexShrink: 0, borderBottom: '1px solid var(--wire)' }}>
        <div>
          <div className="mt">YT VIDEO OPS</div>
          <div style={{ fontSize: 8, letterSpacing: '1.5px', color: 'var(--muted)', marginTop: 2 }} id="yt-ch-name">
            CHANNEL NOT CONNECTED
          </div>
        </div>
        <button className="btn-inline" onClick={() => {}}>⟳ REFRESH</button>
      </div>
      <div className="yt-list">
        {ytVideos.length === 0 ? (
          <div style={{ textAlign: 'center', opacity: .2, padding: 60 }}>
            <div style={{ fontFamily: 'var(--head)', fontSize: 60, letterSpacing: 8, color: 'var(--muted)' }}>OFFLINE</div>
            <div style={{ fontSize: 8, letterSpacing: 3, color: 'var(--muted)', marginTop: 10 }}>CONNECT YOUTUBE TO LOAD VIDEOS</div>
          </div>
        ) : ytVideos.map(v => (
          <div key={v.id} className="yt-item anim-in">
            <img
              className="yt-thumb"
              src={v.thumbnail}
              loading="lazy"
              onError={e => { (e.target as HTMLImageElement).style.background = 'var(--panel)'; }}
              alt=""
            />
            <div>
              <div className="yt-title">{v.title}</div>
              <div className="yt-meta">
                {v.scheduledAt && (
                  <span style={{ color: 'var(--ch3)' }}>
                    SCHED: {new Date(v.scheduledAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} ·{' '}
                  </span>
                )}
                VIEWS: {v.views.toLocaleString()} · LIKES: {v.likes.toLocaleString()} ·{' '}
                <span style={{ color: v.privacyStatus === 'public' ? 'var(--acid)' : v.privacyStatus === 'private' ? 'var(--hot)' : 'var(--ch3)' }}>
                  {v.privacyStatus.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="yt-actions">
              <a
                href={v.url}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: 8, padding: '4px 10px', border: '1px solid rgba(255,56,96,.3)', color: 'var(--hot)', borderRadius: 1, textDecoration: 'none', letterSpacing: 1, display: 'block', textAlign: 'center' }}
              >OPEN</a>
              <button className="btn-inline" style={{ fontSize: 8 }} onClick={() => addToCalendar(v.id)}>ADD TO CAL</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
