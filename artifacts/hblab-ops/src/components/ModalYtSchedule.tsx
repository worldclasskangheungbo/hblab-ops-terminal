import { useState } from 'react';
import { useStore } from '../store';
import { toast } from './Toast';

export function ModalYtSchedule() {
  const { updateItem, ytConnected } = useStore();
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<Array<{ msg: string; cls: string }>>([]);

  function close() {
    document.getElementById('modal-yt-schedule')?.classList.remove('on');
    setLogs([]);
  }

  function addLog(msg: string, cls: string) {
    setLogs(prev => [...prev, { msg, cls }]);
  }

  async function run() {
    const videoId = (document.getElementById('sch-video-id') as HTMLInputElement)?.value.trim();
    const title = (document.getElementById('sch-title') as HTMLInputElement)?.value.trim();
    const date = (document.getElementById('sch-date') as HTMLInputElement)?.value;
    const time = (document.getElementById('sch-time') as HTMLInputElement)?.value;
    if (!videoId || !date) { toast('VIDEO ID + DATE REQUIRED'); return; }
    setLoading(true);
    addLog('PUSHING TO YOUTUBE API...', 'info');
    try {
      if (!ytConnected) throw new Error('YT NOT CONNECTED');
      const publishAt = new Date(`${date}T${time}:00+09:00`).toISOString();
      const resp = await (window as any).gapi.client.youtube.videos.update({
        part: 'status,snippet',
        resource: {
          id: videoId,
          snippet: title ? { title } : undefined,
          status: { privacyStatus: 'private', publishAt, selfDeclaredMadeForKids: false }
        },
      });
      addLog('✓ SCHEDULED: ' + new Date(resp.result.status.publishAt).toLocaleString('ko-KR'), 'ok');
      const itemId = window._ytScheduleItemId;
      if (itemId) {
        updateItem(itemId, { ytId: videoId, ytUrl: `https://youtu.be/${videoId}`, status: 'ready' });
      }
      toast('YT SCHEDULE APPLIED');
    } catch (e: any) {
      addLog('✗ ERROR: ' + e.message, 'err');
      toast('SCHEDULE FAILED');
    }
    setLoading(false);
  }

  return (
    <div className="modal-bg" id="modal-yt-schedule">
      <div className="modal">
        <div className="mh">
          <span className="mt">YT SCHEDULE OP</span>
          <button className="mc-btn" onClick={close}>✕</button>
        </div>
        <div className="mb">
          <div className="info-box">Applies publish schedule to an existing private YouTube video.</div>
          <div className="field">
            <span className="f-label">Video ID</span>
            <input id="sch-video-id" type="text" placeholder="dQw4w9WgXcQ" />
          </div>
          <div className="field">
            <span className="f-label">Title Override</span>
            <input id="sch-title" type="text" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <span className="f-label">Publish Date</span>
              <input id="sch-date" type="date" />
            </div>
            <div className="field">
              <span className="f-label">Publish Time (KST)</span>
              <input id="sch-time" type="time" defaultValue="18:00" />
            </div>
          </div>
          {logs.length > 0 && (
            <div id="sch-log" className="log-box" style={{ marginTop: 8 }}>
              {logs.map((l, i) => <div key={i} className={`l-${l.cls}`}>{l.msg}</div>)}
            </div>
          )}
        </div>
        <div className="mf">
          <button className="btn-primary" style={{ margin: 0 }} id="sch-btn" onClick={run} disabled={loading}>
            {loading && <span className="sp"></span>} PUSH TO YOUTUBE
          </button>
          <button className="btn-sec" style={{ width: 'auto', padding: '8px 18px', margin: 0 }} onClick={close}>ABORT</button>
        </div>
      </div>
    </div>
  );
}
