import { useStore } from '../store';
import { toast } from './Toast';

declare global {
  interface Window {
    gapi: any;
    google: any;
    tokenClient: any;
    gapiReady: boolean;
    gsiReady: boolean;
  }
}

export function TopBar() {
  const { claudeKey, gcpClientId, ytConnected, ytApiKey, items, setYtConnected, setYtVideos, ytVideos, addItem, persist } = useStore();

  function openSettings() {
    document.getElementById('modal-settings')?.classList.add('on');
  }

  function openAddModal() {
    document.getElementById('modal-add')?.classList.add('on');
  }

  function openTimingModal() {
    document.getElementById('modal-timing')?.classList.add('on');
  }

  function initGsi() {
    if (!window.google?.accounts?.oauth2) return;
    window.tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: gcpClientId,
      scope: 'https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.readonly',
      callback: async (resp: any) => {
        if (resp.error) { toast('LOGIN FAILED: ' + resp.error); return; }
        setYtConnected(true);
        const loginBtn = document.getElementById('btn-yt-login');
        if (loginBtn) { loginBtn.textContent = 'YT ✓'; (loginBtn as HTMLButtonElement).disabled = true; }
        const syncBtn = document.getElementById('btn-yt-sync');
        if (syncBtn) (syncBtn as HTMLButtonElement).disabled = false;
        toast('YOUTUBE CONNECTED');
        await ytSync();
      },
    });
    window.gsiReady = true;
  }

  function initGapi() {
    if (!gcpClientId) return;
    window.gapi.load('client', async () => {
      try {
        await window.gapi.client.init({
          apiKey: ytApiKey || undefined,
          discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/youtube/v3/rest'],
        });
        window.gapiReady = true;
        initGsi();
      } catch (e) { toast('YT API INIT FAILED'); }
    });
  }

  function ytLogin() {
    if (!gcpClientId) { openSettings(); return; }
    if (!window.gapiReady) { initGapi(); setTimeout(ytLogin, 1500); return; }
    if (!window.gsiReady) initGsi();
    const sp = document.getElementById('yt-sp');
    if (sp) sp.style.display = 'inline-block';
    window.tokenClient.requestAccessToken({ prompt: '' });
  }

  async function ytSync() {
    if (!ytConnected) { toast('YOUTUBE NOT CONNECTED'); return; }
    const syncBtn = document.getElementById('btn-yt-sync') as HTMLButtonElement;
    if (syncBtn) { syncBtn.textContent = 'SYNCING...'; syncBtn.disabled = true; }
    try {
      const chR = await window.gapi.client.youtube.channels.list({ part: 'snippet,statistics,contentDetails', mine: true });
      const ch = chR.result.items?.[0];
      if (!ch) throw new Error('No channel found');
      const chNameEl = document.getElementById('yt-ch-name');
      if (chNameEl) chNameEl.textContent = ch.snippet.title.toUpperCase() + ' · SUBS ' + parseInt(ch.statistics.subscriberCount || 0).toLocaleString();
      const uploadsId = ch.contentDetails.relatedPlaylists.uploads;
      const plR = await window.gapi.client.youtube.playlistItems.list({ part: 'snippet', playlistId: uploadsId, maxResults: 25 });
      const ids = plR.result.items.map((i: any) => i.snippet.resourceId.videoId);
      if (ids.length) {
        const vR = await window.gapi.client.youtube.videos.list({ part: 'snippet,status,statistics', id: ids.join(',') });
        const videos = vR.result.items.map((v: any) => ({
          id: v.id, title: v.snippet.title,
          publishedAt: v.snippet.publishedAt,
          scheduledAt: v.status.publishAt || null,
          privacyStatus: v.status.privacyStatus,
          thumbnail: v.snippet.thumbnails?.medium?.url || '',
          views: parseInt(v.statistics.viewCount || 0),
          likes: parseInt(v.statistics.likeCount || 0),
          url: `https://youtu.be/${v.id}`,
        }));
        setYtVideos(videos);
        let added = 0;
        videos.filter((v: any) => v.scheduledAt).forEach((v: any) => {
          if (!items.some(it => it.ytId === v.id)) {
            addItem({ id: 'ev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: v.title, channel: 0, date: v.scheduledAt.slice(0, 10), time: v.scheduledAt.slice(11, 16), status: 'ready', osmu: 'longform', memo: 'YT SYNC', ytId: v.id, ytUrl: v.url });
            added++;
          }
        });
        toast(`SYNC COMPLETE · ${videos.length} VIDEOS${added ? ` · +${added} SCHEDULED` : ''}`);
      }
    } catch (e: any) { toast('SYNC FAILED: ' + e.message?.slice(0, 40)); }
    if (syncBtn) { syncBtn.textContent = '⟳ SYNC'; syncBtn.disabled = false; }
  }

  return (
    <div className="bar">
      <div className="logo">
        <span className="logo-mark">HBLAB</span>
        <div className="logo-slash"></div>
        <div className="logo-sub">
          <span className="logo-mod">OPS TERMINAL</span>
          <span className="logo-ver">CALENDAR SYSTEM v4 · REAL API</span>
        </div>
      </div>
      <div className="bar-right">
        <div className={`lamp ${claudeKey ? 'ok' : 'blink'}`} id="p-claude">
          <div className="lamp-dot"></div>
          <span>CLAUDE</span>
        </div>
        <div className={`lamp ${ytConnected ? 'yt' : ''}`} id="p-yt">
          <div className="lamp-dot" style={!ytConnected ? { background: 'var(--muted)' } : undefined}></div>
          <span>YOUTUBE</span>
        </div>
        <div className="lamp" id="p-events">
          <div className="lamp-dot" style={{ background: 'var(--muted)' }}></div>
          <span>{items.length} OPS</span>
        </div>
        <button className="op-btn yt-btn" id="btn-yt-login" onClick={ytLogin}>
          <span className="sp" id="yt-sp" style={{ display: 'none' }}></span> YT LOGIN
        </button>
        <button className="op-btn" id="btn-yt-sync" onClick={ytSync} disabled={!ytConnected}>⟳ SYNC</button>
        <button className="op-btn acid" onClick={openAddModal}>+ NEW</button>
        <button className="op-btn" id="btn-timing" onClick={openTimingModal}>⚡ TIMING AI</button>
        <button className="op-btn" onClick={openSettings}>⚙</button>
      </div>
    </div>
  );
}
