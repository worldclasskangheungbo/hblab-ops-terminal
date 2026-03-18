import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/claude/status", async (_req, res) => {
  const hasReplit = !!(process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL && process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY);
  const userKey = await getUserClaudeKey();
  res.json({
    connected: hasReplit || !!userKey,
    provider: hasReplit ? 'replit' : (userKey ? 'user_key' : 'none'),
  });
});

router.post("/claude/generate-meta", async (req, res) => {
  try {
    const config = await getClaudeConfig(req.body.claudeKey);
    if (!config) return res.status(400).json({ error: "CLAUDE API NOT CONNECTED" });

    const { title, niche } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });

    const result = await callClaude(config, {
      system: 'YouTube 메타데이터 전문가. JSON만.',
      user: `제목:"${title}"\n니치:${niche || ''}\nJSON:{"description":"SEO 설명 300자","tags":["t1","t2","t3","t4","t5","t6","t7","t8"],"threads_post":"Threads 150자 이모지","shorts_hook":"쇼츠 훅 15초","ig_caption":"IG 캡션"}`,
      maxTokens: 8192,
    });
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message?.slice(0, 200) });
  }
});

router.post("/claude/timing-analysis", async (req, res) => {
  try {
    const config = await getClaudeConfig(req.body.claudeKey);
    if (!config) return res.status(400).json({ error: "CLAUDE API NOT CONNECTED" });

    const { niche } = req.body;
    if (!niche) return res.status(400).json({ error: "niche required" });

    const result = await callClaude(config, {
      system: 'YouTube analytics expert. JSON only.',
      user: `Korean YouTube niche: "${niche}"\nReturn optimal upload schedule as JSON:\n{"weekly_schedule":{"월":{"07:00":65,"12:00":72,"18:00":95,"21:00":88},"화":{"07:00":60,"12:00":70,"18:00":92,"21:00":85},"수":{"07:00":58,"12:00":68,"18:00":90,"21:00":82},"목":{"07:00":55,"12:00":65,"18:00":88,"21:00":80},"금":{"07:00":62,"12:00":74,"18:00":94,"21:00":86},"토":{"07:00":70,"12:00":78,"18:00":85,"21:00":75},"일":{"07:00":68,"12:00":76,"18:00":82,"21:00":72}},"insight":"2-3 sentence Korean audience analysis","osmu_strategy":"Multi-platform timing strategy"}`,
      maxTokens: 8192,
    });
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message?.slice(0, 200) });
  }
});

router.post("/claude/generate-script", async (req, res) => {
  try {
    const config = await getClaudeConfig(req.body.claudeKey);
    if (!config) return res.status(400).json({ error: "CLAUDE API NOT CONNECTED" });

    const { title, niche, duration } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });

    const dur = duration || '10-15분';
    const result = await callClaude(config, {
      system: `당신은 한국 유튜브 영상 전문 스크립트 작가입니다. 시청자를 사로잡는 훅, 논리적 구조, 감정적 전달을 모두 갖춘 완성도 높은 스크립트를 작성합니다. JSON 형식으로만 응답하세요.`,
      user: `제목: "${title}"
니치: ${niche || '일반'}
목표 영상 길이: ${dur}

다음 JSON 형식으로 완전한 영상 스크립트를 작성하세요:
{
  "hook": "처음 5초 훅 (시청자를 잡는 강력한 오프닝, 2-3문장)",
  "intro": "인트로 (채널 소개 + 영상 개요, 3-4문장)",
  "sections": [
    {
      "title": "섹션 제목",
      "content": "해당 섹션의 상세 스크립트 (5-8문장, 자연스러운 구어체)",
      "visual_note": "이 부분에서 보여줄 영상/자료 설명"
    }
  ],
  "climax": "핵심 메시지 또는 반전 포인트 (2-3문장)",
  "outro": "마무리 + CTA (구독/좋아요/댓글 유도, 2-3문장)",
  "estimated_duration": "예상 영상 길이",
  "tone": "톤앤매너 설명 (예: 진지하면서도 위트있는)",
  "target_audience": "타겟 시청자층"
}

섹션은 4-6개로 구성하고, 각 섹션 content는 실제로 읽을 수 있는 완성된 문장으로 작성하세요. 구어체로 자연스럽게 작성하되, 정보 밀도를 높게 유지하세요.`,
      maxTokens: 8192,
    });
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message?.slice(0, 200) });
  }
});

router.post("/claude/generate-thumbnail-prompt", async (req, res) => {
  try {
    const config = await getClaudeConfig(req.body.claudeKey);
    if (!config) return res.status(400).json({ error: "CLAUDE API NOT CONNECTED" });

    const { title, niche } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });

    const result = await callClaude(config, {
      system: 'YouTube 썸네일 디자인 전문가. JSON만 응답.',
      user: `제목: "${title}"\n니치: ${niche || ''}\n\n이 영상의 클릭률 높은 유튜브 썸네일을 위한 이미지 생성 프롬프트를 작성하세요.\nJSON: {"prompt":"detailed English image generation prompt for a YouTube thumbnail, cinematic style, bold colors, dramatic lighting, no text overlay, 16:9 aspect ratio","style_description":"스타일 설명 (한국어)","color_palette":"주요 색상 팔레트"}`,
      maxTokens: 8192,
    });
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message?.slice(0, 200) });
  }
});

router.post("/claude/osmu-generate", async (req, res) => {
  try {
    const config = await getClaudeConfig(req.body.claudeKey);
    if (!config) return res.status(400).json({ error: "CLAUDE API NOT CONNECTED" });

    const { title, niche } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });

    const result = await callClaude(config, {
      system: 'OSMU content strategist. JSON only.',
      user: `Video:"${title}" Niche:${niche || ''}\nJSON:{"threads_post":"150자 이모지포함","shorts_script":"15초 훅+CTA","ig_caption":"200자","alt_titles":["제목1","제목2","제목3"]}`,
      maxTokens: 8192,
    });
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message?.slice(0, 200) });
  }
});

interface ClaudeConfig {
  baseUrl: string;
  apiKey: string;
}

async function getUserClaudeKey(): Promise<string | null> {
  try {
    const rows = await db.select().from(settingsTable);
    const map: Record<string, string> = {};
    for (const r of rows) map[r.key] = r.value;
    return map.claude_key || null;
  } catch {
    return null;
  }
}

async function getClaudeConfig(clientKey?: string): Promise<ClaudeConfig | null> {
  const replitBase = process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL;
  const replitKey = process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY;
  if (replitBase && replitKey) {
    return { baseUrl: replitBase, apiKey: replitKey };
  }

  const userKey = clientKey || await getUserClaudeKey();
  if (userKey) {
    return { baseUrl: 'https://api.anthropic.com', apiKey: userKey };
  }

  return null;
}

interface ClaudeCallOpts {
  system: string;
  user: string;
  maxTokens?: number;
}

async function callClaude(config: ClaudeConfig, opts: ClaudeCallOpts): Promise<any> {
  const body: any = {
    model: 'claude-sonnet-4-6',
    max_tokens: opts.maxTokens || 8192,
    system: opts.system,
    messages: [{ role: 'user', content: opts.user }],
  };

  const r = await fetch(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  });

  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`Claude API ${r.status}: ${errText.slice(0, 150)}`);
  }

  const data = await r.json();
  const txt = data.content.find((b: any) => b.type === 'text')?.text || '';
  return JSON.parse(txt.replace(/```json|```/g, '').trim());
}

export default router;
