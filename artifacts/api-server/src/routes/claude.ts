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
