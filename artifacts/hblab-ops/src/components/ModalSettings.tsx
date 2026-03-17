import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { toast } from './Toast';

export function ModalSettings() {
  const { claudeKey, gcpClientId, ytApiKey, channels, setSettings, updateChannel, persist } = useStore();
  const [cKey, setCKey] = useState('');
  const [gcp, setGcp] = useState('');
  const [ytKey, setYtKey] = useState('');
  const [chNames, setChNames] = useState<string[]>([]);

  useEffect(() => {
    const el = document.getElementById('modal-settings');
    if (!el) return;
    const obs = new MutationObserver(() => {
      if (el.classList.contains('on')) {
        setCKey(claudeKey);
        setGcp(gcpClientId);
        setYtKey(ytApiKey);
        setChNames(channels.map(c => c.name));
      }
    });
    obs.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, [claudeKey, gcpClientId, ytApiKey, channels]);

  function save() {
    setSettings(cKey, gcp, ytKey);
    chNames.forEach((name, i) => { if (name.trim()) updateChannel(i, name.trim()); });
    persist();
    document.getElementById('modal-settings')?.classList.remove('on');
    toast('SETTINGS SAVED');
  }

  return (
    <div className="modal-bg" id="modal-settings">
      <div className="modal" style={{ width: 520 }}>
        <div className="mh">
          <span className="mt">API CONFIG</span>
          <button className="mc-btn" onClick={() => document.getElementById('modal-settings')?.classList.remove('on')}>✕</button>
        </div>
        <div className="mb">
          <div className="info-box">Keys stored in browser LocalStorage only. Never transmitted to external servers.</div>
          <div className="sec-h">Anthropic</div>
          <div className="field">
            <span className="f-label">Claude API Key</span>
            <input type="password" placeholder="sk-ant-..." value={cKey} onChange={e => setCKey(e.target.value)} />
          </div>
          <div className="sec-h">Google / YouTube</div>
          <div className="field">
            <span className="f-label">GCP OAuth Client ID</span>
            <input type="text" placeholder="xxx.apps.googleusercontent.com" value={gcp} onChange={e => setGcp(e.target.value)} />
          </div>
          <div className="field">
            <span className="f-label">YouTube Data API Key</span>
            <input type="text" placeholder="AIza..." value={ytKey} onChange={e => setYtKey(e.target.value)} />
          </div>
          <div className="sec-h">Channel Config</div>
          {channels.map((ch, i) => (
            <div key={ch.id} style={{ display: 'grid', gridTemplateColumns: '14px 1fr 60px', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: ch.hex, display: 'inline-block', boxShadow: `0 0 8px ${ch.hex}66` }}></span>
              <input
                type="text"
                value={chNames[i] || ''}
                placeholder={`CH-0${i + 1}`}
                onChange={e => setChNames(prev => { const n = [...prev]; n[i] = e.target.value; return n; })}
              />
              <span style={{ fontSize: 8, color: 'var(--muted)', letterSpacing: 1 }}>CH-0{i + 1}</span>
            </div>
          ))}
        </div>
        <div className="mf">
          <button className="btn-primary" style={{ margin: 0 }} onClick={save}>SAVE & CONNECT</button>
          <button className="btn-sec" style={{ width: 'auto', padding: '8px 18px', margin: 0 }} onClick={() => document.getElementById('modal-settings')?.classList.remove('on')}>CANCEL</button>
        </div>
      </div>
    </div>
  );
}
