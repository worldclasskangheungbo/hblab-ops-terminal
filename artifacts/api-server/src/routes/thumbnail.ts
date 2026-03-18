import { Router, type IRouter } from "express";
import * as path from "path";
import * as fs from "fs";

const router: IRouter = Router();

const THUMB_DIR = path.resolve(process.cwd(), "../../attached_assets/thumbnails");

if (!fs.existsSync(THUMB_DIR)) {
  fs.mkdirSync(THUMB_DIR, { recursive: true });
}

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '');
}

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

router.post("/thumbnail/generate", async (req, res) => {
  try {
    const { itemId, prompt } = req.body;
    if (!itemId || !prompt) return res.status(400).json({ error: "itemId and prompt required" });

    const safeId = sanitizeId(itemId);
    if (!safeId) return res.status(400).json({ error: "invalid itemId" });

    const filename = `thumb_${safeId}.png`;
    const outputPath = path.join(THUMB_DIR, filename);
    if (!outputPath.startsWith(THUMB_DIR)) return res.status(400).json({ error: "invalid path" });

    const baseUrl = process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL;
    if (!baseUrl) {
      return res.status(400).json({ error: "AI integration not configured" });
    }

    const apiBase = baseUrl.replace('/anthropic/v1', '');
    const apiKey = process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY || '';

    const genRes = await fetch(`${apiBase}/google-ai/v1beta/models/imagen-3.0-generate-002:predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        instances: [{ prompt: prompt }],
        parameters: {
          sampleCount: 1,
          aspectRatio: '16:9',
        },
      }),
    });

    if (!genRes.ok) {
      const errText = await genRes.text();

      const placeholderSvg = generatePlaceholderThumbnail(prompt);
      fs.writeFileSync(outputPath.replace('.png', '.svg'), placeholderSvg);

      const svgFilename = filename.replace('.png', '.svg');
      const url = `/api/thumbnails/${svgFilename}`;
      res.json({ url, method: 'placeholder' });
      return;
    }

    const genData = await genRes.json();
    const b64 = genData.predictions?.[0]?.bytesBase64Encoded;
    if (b64) {
      fs.writeFileSync(outputPath, Buffer.from(b64, 'base64'));
      const url = `/api/thumbnails/${filename}`;
      res.json({ url, method: 'ai' });
    } else {
      throw new Error('No image data returned');
    }
  } catch (e: any) {
    res.status(500).json({ error: e.message?.slice(0, 200) });
  }
});

router.get("/thumbnails/:filename", (req, res) => {
  const safeFilename = path.basename(req.params.filename);
  if (!/^thumb_[a-zA-Z0-9_-]+\.(png|svg)$/.test(safeFilename)) {
    return res.status(400).json({ error: "invalid filename" });
  }
  const filePath = path.join(THUMB_DIR, safeFilename);
  if (!filePath.startsWith(THUMB_DIR) || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: "not found" });
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = ext === '.svg' ? 'image/svg+xml' : 'image/png';
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", "public, max-age=86400");
  fs.createReadStream(filePath).pipe(res);
});

function generatePlaceholderThumbnail(prompt: string): string {
  const colors = ['#ff4060', '#2196f3', '#00e676', '#ff9800', '#e040fb', '#00bcd4'];
  const c1 = colors[Math.floor(Math.random() * colors.length)];
  const c2 = colors[Math.floor(Math.random() * colors.length)];
  const shortPrompt = escapeXml(prompt.slice(0, 60));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${c1};stop-opacity:0.3"/>
      <stop offset="100%" style="stop-color:${c2};stop-opacity:0.3"/>
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="1280" height="720" fill="#080c18"/>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <circle cx="640" cy="300" r="180" fill="none" stroke="${c1}" stroke-width="2" opacity="0.4"/>
  <circle cx="640" cy="300" r="120" fill="none" stroke="${c2}" stroke-width="1.5" opacity="0.3"/>
  <text x="640" y="320" font-family="sans-serif" font-size="42" fill="white" text-anchor="middle" filter="url(#glow)" opacity="0.9">AI THUMBNAIL</text>
  <text x="640" y="420" font-family="monospace" font-size="14" fill="#4a5580" text-anchor="middle">${shortPrompt}</text>
  <rect x="40" y="40" width="4" height="640" fill="${c1}" opacity="0.6"/>
  <rect x="1236" y="40" width="4" height="640" fill="${c2}" opacity="0.6"/>
</svg>`;
}

export default router;
