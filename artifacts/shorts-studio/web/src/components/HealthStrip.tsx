import type { HealthReport } from "../api";

export function HealthStrip({ health }: { health: HealthReport | null }) {
  if (!health) {
    return (
      <div className="health-grid">
        <Card name="Claude" status="…" ok />
        <Card name="SenseNova-U1" status="…" ok />
        <Card name="FFmpeg" status="…" ok />
      </div>
    );
  }

  const sense = health.sensenova;
  return (
    <div className="health-grid">
      <Card
        name="Claude"
        status={health.claude ? "OK" : "MISSING"}
        ok={health.claude}
        detail={health.claude ? "API key resolved" : "Set Claude key in sidebar"}
      />
      <Card
        name="SenseNova-U1"
        status={
          sense ? (sense.mode === "real" ? "REAL" : "MOCK") : "OFFLINE"
        }
        ok={!!sense}
        detail={
          sense
            ? sense.mode === "real"
              ? sense.model_id
              : (sense.load_error || "running in mock mode")
            : "start sensenova-server on :8090"
        }
      />
      <Card
        name="FFmpeg"
        status={health.ffmpeg.ok ? health.ffmpeg.version || "OK" : "MISSING"}
        ok={health.ffmpeg.ok}
        detail={health.ffmpeg.ok ? "ready to assemble" : "install ffmpeg"}
      />
    </div>
  );
}

function Card({
  name,
  status,
  ok,
  detail,
}: {
  name: string;
  status: string;
  ok: boolean;
  detail?: string;
}) {
  return (
    <div className={`health-card ${ok ? "ok" : "warn"}`}>
      <div className="name">{name}</div>
      <div className="val">{status}</div>
      {detail ? <div className="detail">{detail}</div> : null}
    </div>
  );
}
