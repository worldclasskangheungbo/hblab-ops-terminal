# shorts-studio

SenseNova-U1 기반 쇼츠 영상 자동 생성 스튜디오. 주제만 입력하면:

1. **Claude** 가 영상을 N개의 씬으로 분할 (자막 + 영어 이미지 프롬프트)
2. **SenseNova-U1** (`artifacts/sensenova-server`) 이 각 씬의 1080×1920 이미지 생성
3. **FFmpeg** 가 Ken Burns 줌 + 자막 번인으로 9:16 MP4 합성

## 패키지 구조

```
artifacts/shorts-studio/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── server/                # Express 5 오케스트레이터 (포트 8091)
│   ├── index.ts
│   ├── app.ts
│   ├── routes/shorts.ts
│   ├── lib/claude.ts      # 씬 기획 (Claude API)
│   ├── lib/sensenova.ts   # sensenova-server HTTP 클라이언트
│   ├── lib/ffmpeg.ts      # 슬라이드쇼 합성
│   ├── lib/jobs.ts        # 인메모리 잡 트래커
│   └── lib/paths.ts
└── web/                   # Vite + React UI (포트 5180)
    ├── index.html
    └── src/
        ├── App.tsx
        ├── api.ts
        └── components/
            ├── HealthStrip.tsx
            ├── PlanEditor.tsx
            └── JobView.tsx
```

생성된 미디어는 `attached_assets/shorts/<jobId>/` 에 저장됩니다.

## 실행

### 1. 사전 요구사항

- Node.js 24 + pnpm
- FFmpeg (시스템 PATH)
- Python 3.10+ (sensenova-server용)
- Claude API key (Anthropic) — 환경변수 `ANTHROPIC_API_KEY`, Replit env
  `AI_INTEGRATIONS_ANTHROPIC_*`, 또는 UI에서 직접 입력

### 2. SenseNova 서버 기동 (별도 터미널)

```bash
cd artifacts/sensenova-server
pip install -r requirements.txt
PORT=8090 python main.py
```

GPU가 없으면 자동으로 mock 모드(그라데이션 placeholder)로 동작합니다.
실제 추론을 원하면 `pip install torch transformers accelerate` 후 재기동.

### 3. shorts-studio 풀스택 기동

```bash
pnpm --filter @workspace/shorts-studio install
pnpm --filter @workspace/shorts-studio run dev
# server: http://localhost:8091  /api/shorts/*
# web:    http://localhost:5180
```

서버 단독: `pnpm --filter @workspace/shorts-studio run dev:server`
웹 단독:   `pnpm --filter @workspace/shorts-studio run dev:web`

### 4. 환경변수

| 변수 | 기본값 | 설명 |
|---|---|---|
| `SHORTS_PORT` | 8091 | Express 서버 포트 |
| `SENSENOVA_URL` | http://127.0.0.1:8090 | SenseNova FastAPI URL |
| `ANTHROPIC_API_KEY` | — | Claude key (또는 UI에서 입력) |
| `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` / `_API_KEY` | — | Replit 통합용 |
| `PORT` (web) | 5180 | Vite dev 서버 포트 |
| `BASE_PATH` (web) | `/` | Vite base 경로 |

## API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/shorts/plan` | 주제 → 씬 플랜 (Claude) |
| POST | `/api/shorts/render` | 플랜 → 잡 생성 (202, jobId 반환) |
| GET | `/api/shorts/jobs/:id` | 잡 상태 폴링 |
| GET | `/api/shorts/jobs` | 최근 잡 목록 |
| GET | `/api/shorts/health` | Claude/SenseNova/FFmpeg 헬스 |
| GET | `/media/shorts/:jobId/:file` | 생성된 이미지/영상 |
