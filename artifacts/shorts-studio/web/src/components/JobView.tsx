import type { Job } from "../api";

export function JobView({ job }: { job: Job }) {
  const pct =
    job.progress.total > 0
      ? Math.round((job.progress.current / job.progress.total) * 100)
      : 0;

  return (
    <div className="panel">
      <h2>RENDER JOB · {job.id}</h2>
      <div className="status-line">
        {job.status} · {job.progress.phase} · {job.progress.current}/
        {job.progress.total}
      </div>
      <div className="progress">
        <div style={{ width: `${pct}%` }} />
      </div>

      {job.error && <div className="error-box">{job.error}</div>}

      {job.videoUrl && (
        <div className="video-block" style={{ marginBottom: 18 }}>
          <video src={job.videoUrl} controls playsInline />
          <div>
            <div className="kv" style={{ marginBottom: 8 }}>
              <b>{job.topic}</b>
            </div>
            <div className="kv">9:16 · MP4 · H.264</div>
            <div className="row-buttons">
              <a href={job.videoUrl} download>
                <button>↓ DOWNLOAD MP4</button>
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="scene-grid">
        {job.scenes.map((s) => (
          <div key={s.index} className="scene-card">
            <div className="scene-thumb">
              {s.imageUrl ? (
                <img src={s.imageUrl} alt={s.caption} />
              ) : (
                <span>queued…</span>
              )}
            </div>
            <div className="scene-meta">
              <div className="cap">{s.caption}</div>
              <div className="row">
                <span>#{s.index + 1}</span>
                <span>{s.durationSec.toFixed(1)}s</span>
              </div>
              {s.mode && (
                <div className="row">
                  <span className={`badge ${s.mode}`}>{s.mode.toUpperCase()}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
