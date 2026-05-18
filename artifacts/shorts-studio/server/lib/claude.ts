/**
 * Claude wrapper that turns a topic or script into a scene plan suitable
 * for image generation + slideshow assembly. Reuses the same env-vs-user-key
 * resolution as artifacts/api-server so it works in Replit and standalone.
 */

import { z } from "zod";

export const SceneSchema = z.object({
  caption: z.string().min(1).max(120),
  image_prompt: z.string().min(1).max(800),
  duration_sec: z.number().min(1).max(10),
});

export const ScenePlanSchema = z.object({
  title: z.string().min(1).max(120),
  hook: z.string().min(1).max(200),
  scenes: z.array(SceneSchema).min(3).max(12),
  cta: z.string().min(1).max(120),
  total_duration_sec: z.number().min(10).max(90),
  visual_style: z.string().min(1).max(200),
});

export type ScenePlan = z.infer<typeof ScenePlanSchema>;

export interface ClaudeConfig {
  baseUrl: string;
  apiKey: string;
}

export function resolveClaudeConfig(clientKey?: string): ClaudeConfig | null {
  const replitBase = process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"];
  const replitKey = process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"];
  if (replitBase && replitKey) {
    return { baseUrl: replitBase, apiKey: replitKey };
  }
  const userKey = clientKey || process.env["ANTHROPIC_API_KEY"];
  if (userKey) {
    return { baseUrl: "https://api.anthropic.com", apiKey: userKey };
  }
  return null;
}

interface PlanInput {
  topic: string;
  niche?: string | undefined;
  scriptOverride?: string | undefined;
  targetDurationSec?: number | undefined;
  language?: "ko" | "en" | undefined;
}

export async function planScenes(
  config: ClaudeConfig,
  input: PlanInput,
): Promise<ScenePlan> {
  const lang = input.language || "ko";
  const target = input.targetDurationSec ?? 45;
  const sceneCount = Math.max(3, Math.min(10, Math.round(target / 5)));

  const system =
    lang === "ko"
      ? "당신은 한국 쇼츠 영상 기획 전문가입니다. JSON만 응답하세요. 어떤 마크다운 펜스도 추가하지 마세요."
      : "You are a short-form video planning expert. Respond with JSON only. No markdown fences.";

  const baseInstruction =
    lang === "ko"
      ? `주제: "${input.topic}"
니치: ${input.niche || "일반"}
목표 길이: ${target}초 (씬 약 ${sceneCount}개)
${input.scriptOverride ? `참고 스크립트:\n${input.scriptOverride}` : ""}

세로형 쇼츠(9:16)를 위한 씬 기획을 JSON으로 작성하세요. 각 씬의 image_prompt는 SenseNova-U1로 전송될 영어 이미지 생성 프롬프트입니다(cinematic, vertical composition, no text overlay 포함). caption은 화면에 자막으로 표시될 짧은 한국어 문장입니다.`
      : `Topic: "${input.topic}"
Niche: ${input.niche || "general"}
Target length: ${target}s (~${sceneCount} scenes)
${input.scriptOverride ? `Reference script:\n${input.scriptOverride}` : ""}

Plan a vertical (9:16) shorts video. Each image_prompt will be sent to SenseNova-U1 (English, cinematic, vertical composition, no text overlay).`;

  const schema = `{
  "title": "쇼츠 영상 제목",
  "hook": "첫 3초 강력한 훅 문장",
  "scenes": [
    {
      "caption": "자막 한 줄 (20자 이내 권장)",
      "image_prompt": "Detailed English prompt for SenseNova-U1, cinematic vertical 9:16, no text",
      "duration_sec": 4
    }
  ],
  "cta": "마지막 CTA 문장",
  "total_duration_sec": ${target},
  "visual_style": "전체 영상의 비주얼 톤(예: dark neon, cinematic, documentary)"
}`;

  const raw = await callClaude(config, {
    system,
    user: `${baseInstruction}\n\nJSON 스키마:\n${schema}`,
    maxTokens: 4096,
  });

  return ScenePlanSchema.parse(raw);
}

interface CallOpts {
  system: string;
  user: string;
  maxTokens?: number;
}

async function callClaude(config: ClaudeConfig, opts: CallOpts): Promise<unknown> {
  const body = {
    model: "claude-sonnet-4-6",
    max_tokens: opts.maxTokens ?? 4096,
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
  };

  const r = await fetch(`${config.baseUrl}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });

  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`Claude API ${r.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await r.json()) as {
    content: Array<{ type: string; text?: string }>;
  };
  const text =
    data.content.find((b) => b.type === "text")?.text ?? "";
  const cleaned = text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}
