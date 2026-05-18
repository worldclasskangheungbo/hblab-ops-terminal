import { useEffect, useState } from "react";
import {
  fetchHealth,
  fetchJob,
  planShort,
  renderShort,
  type HealthReport,
  type Job,
  type ScenePlan,
} from "./api";
import { HealthStrip } from "./components/HealthStrip";
import { PlanEditor } from "./components/PlanEditor";
import { JobView } from "./components/JobView";

const LS_KEY = "shorts_studio_settings_v1";

interface PersistedSettings {
  claudeKey?: string;
}

export function App() {
  const [topic, setTopic] = useState<string>("");
  const [niche, setNiche] = useState<string>("");
  const [scriptOverride, setScriptOverride] = useState<string>("");
  const [duration, setDuration] = useState<number>(45);
  const [language, setLanguage] = useState<"ko" | "en">("ko");
  const [claudeKey, setClaudeKey] = useState<string>("");

  const [health, setHealth] = useState<HealthReport | null>(null);
  const [plan, setPlan] = useState<ScenePlan | null>(null);
  const [planning, setPlanning] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [rendering, setRendering] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const s = JSON.parse(raw) as PersistedSettings;
        if (s.claudeKey) setClaudeKey(s.claudeKey);
      }
    } catch {
      // ignore
    }
    void refreshHealth();
  }, []);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    async function tick() {
      try {
        const next = await fetchJob(jobId!);
        if (cancelled) return;
        setJob(next);
        if (next.status === "done" || next.status === "failed") {
          setRendering(false);
          return;
        }
      } catch (e) {
        if (cancelled) return;
        setRenderError(e instanceof Error ? e.message : String(e));
      }
      timer = setTimeout(tick, 1500);
    }
    void tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [jobId]);

  async function refreshHealth() {
    try {
      setHealth(await fetchHealth());
    } catch {
      setHealth(null);
    }
  }

  function persistSettings() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ claudeKey }));
    } catch {
      // ignore
    }
  }

  async function onPlan() {
    if (!topic.trim()) {
      setPlanError("주제를 입력하세요");
      return;
    }
    persistSettings();
    setPlanning(true);
    setPlanError(null);
    setPlan(null);
    setJob(null);
    setJobId(null);
    try {
      const next = await planShort({
        topic: topic.trim(),
        niche: niche.trim() || undefined,
        scriptOverride: scriptOverride.trim() || undefined,
        targetDurationSec: duration,
        language,
        claudeKey: claudeKey || undefined,
      });
      setPlan(next);
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : String(e));
    } finally {
      setPlanning(false);
    }
  }

  async function onRender() {
    if (!plan) return;
    setRendering(true);
    setRenderError(null);
    setJob(null);
    try {
      const id = await renderShort({
        topic: topic.trim() || plan.title,
        plan,
        styleSuffix: plan.visual_style,
      });
      setJobId(id);
    } catch (e) {
      setRenderError(e instanceof Error ? e.message : String(e));
      setRendering(false);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">SHORTS STUDIO</div>
        <div className="brand-sub">SenseNova-U1 · v0.1</div>

        <div className="section-title">INPUT</div>

        <label>주제 / TOPIC</label>
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="예: 비트코인 반감기 핵심 3가지"
        />

        <label>니치 / NICHE (옵션)</label>
        <input
          type="text"
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          placeholder="예: 크립토, 자기계발…"
        />

        <label>참고 스크립트 (옵션)</label>
        <textarea
          value={scriptOverride}
          onChange={(e) => setScriptOverride(e.target.value)}
          placeholder="이미 작성한 스크립트가 있다면 붙여넣기"
        />

        <label>목표 길이 (초)</label>
        <input
          type="number"
          value={duration}
          min={15}
          max={90}
          step={5}
          onChange={(e) => setDuration(Number(e.target.value))}
        />

        <label>언어</label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as "ko" | "en")}
        >
          <option value="ko">한국어</option>
          <option value="en">English</option>
        </select>

        <div className="section-title">CREDENTIALS</div>
        <label>Claude API key (옵션)</label>
        <input
          type="password"
          value={claudeKey}
          onChange={(e) => setClaudeKey(e.target.value)}
          placeholder="sk-ant-…"
        />
        <div className="hint">
          비워두면 환경변수(<code>AI_INTEGRATIONS_ANTHROPIC_*</code> 또는{" "}
          <code>ANTHROPIC_API_KEY</code>)에서 자동 조회합니다.
        </div>

        <div className="row-buttons">
          <button onClick={onPlan} disabled={planning}>
            {planning ? "PLANNING…" : "1. PLAN SCENES"}
          </button>
          <button className="ghost" onClick={refreshHealth}>
            ↻ HEALTH
          </button>
        </div>

        {planError && <div className="error-box">{planError}</div>}
        {renderError && <div className="error-box">{renderError}</div>}
      </aside>

      <main className="main">
        <HealthStrip health={health} />

        {!plan && !job && (
          <div className="panel">
            <h2>WORKFLOW</h2>
            <ol style={{ lineHeight: 1.7, color: "var(--text-dim)" }}>
              <li>좌측에서 주제를 입력하고 <b>PLAN SCENES</b> 클릭</li>
              <li>Claude가 한 영상을 N개 씬으로 분할 → 자막+이미지 프롬프트 생성</li>
              <li>씬별로 캡션/프롬프트/길이를 수정한 뒤 <b>GENERATE</b></li>
              <li>SenseNova-U1이 각 씬 이미지를 생성</li>
              <li>FFmpeg가 1080×1920 MP4로 합성 (Ken Burns + 자막)</li>
            </ol>
            <div className="hint">
              SenseNova가 <b>MOCK</b> 모드면 그라데이션 placeholder가 생성됩니다.
              실제 추론은 GPU 환경에서 sensenova-server에 torch/transformers를
              설치해야 활성화됩니다.
            </div>
          </div>
        )}

        {plan && !job && (
          <PlanEditor
            plan={plan}
            onChange={setPlan}
            onRender={onRender}
            rendering={rendering}
          />
        )}

        {job && <JobView job={job} />}
      </main>
    </div>
  );
}
