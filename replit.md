# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite (hblab-ops), Zustand state management
- **UI**: Pure custom CSS (NOT Tailwind) with terminal dark aesthetic

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080, path /api)
│   └── hblab-ops/          # React+Vite frontend (port 23184, path /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema (lib/db/src/schema/index.ts)

- **channels** — id (serial PK), name, hex (color)
- **items** — id (text PK), title, channel, date, time, status, osmu, memo, yt_id, yt_url, osmu_generated, generated_meta (jsonb), generated_script (text), thumbnail_url (text), checklist (jsonb), created_at, updated_at
- **settings** — key (text PK), value

## API Endpoints (artifacts/api-server)

- `GET /api/healthz` — Health check
- `GET /api/items` — List all items
- `POST /api/items` — Create item
- `PATCH /api/items/:id` — Update item
- `DELETE /api/items/:id` — Delete item
- `POST /api/items/sync` — Bulk upsert items (used for localStorage→DB sync)
- `GET /api/channels` — List all channels
- `POST /api/channels/sync` — Bulk upsert channels
- `PATCH /api/channels/:id` — Update channel
- `GET /api/settings` — Get all settings as key-value map
- `PUT /api/settings` — Update settings (key-value pairs in body)
- `GET /api/claude/status` — Claude AI connection status
- `POST /api/claude/generate-meta` — Generate content metadata via Claude
- `POST /api/claude/timing-analysis` — Upload timing analysis via Claude
- `POST /api/claude/osmu-generate` — OSMU chain content generation via Claude
- `POST /api/claude/generate-script` — Script generation via Claude
- `POST /api/claude/generate-thumbnail-prompt` — Thumbnail prompt generation via Claude
- `POST /api/thumbnail/generate` — Generate AI thumbnail image (imagen fallback to SVG placeholder)
- `GET /api/thumbnails/:filename` — Serve generated thumbnail files

## Frontend App (artifacts/hblab-ops)

**HBLAB OPS TERMINAL** — Korean-language YouTube content operations management system.

### Architecture
- **State**: Zustand store with dual persistence (localStorage + PostgreSQL API)
- **API Strategy**: Optimistic UI (update state immediately, sync to API in background)
- **Fallback**: If API is offline, app works fully from localStorage
- **External APIs**: Claude (Anthropic) and YouTube (Google) called directly from browser

### Views
- **Dashboard** — Channel performance analytics, production pipeline visualization, OSMU distribution, upcoming/published lists
- **Calendar** — Weekly drag-and-drop grid, 6 channels × 7 days, progress bars on cards, drag highlight effects
- **Kanban** — 6 status columns (plan → script → voice → edit → ready → done), progress bars + percentages
- **YT Videos** — YouTube channel sync, video metadata, scheduling
- **OSMU Ops** — Multi-platform content chain tracking and generation

### Modals
- ModalSettings — API keys (Claude, GCP, YouTube)
- ModalAdd — Create content item (with Claude meta generation)
- ModalDetail — 3-tab view (INFO / SCRIPT / THUMBNAIL): status management, AI script generation, AI thumbnail generation, interactive checklist with progress bars
- ModalYtSchedule — YouTube video scheduling
- ModalTiming — Claude-powered upload timing analyzer
- ModalOsmuGen — OSMU chain content generator

### Design
- Pure custom CSS in index.css (NOT Tailwind)
- Fonts: Bebas Neue (headings) + JetBrains Mono (body)
- Dark terminal aesthetic: neon glows, scanlines, ambient edge effects
- Modal open/close: DOM classList.add/remove('on')
- Inter-component events: CustomEvent dispatch (e.g. 'open-detail', 'open-osmu-gen')
- Search: Real-time search bar with status/channel filtering, search dropdown with results
- Checklist: Per-item production checklist (default 6 tasks), custom task addition, progress tracking

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — `pnpm run typecheck`
- **`emitDeclarationOnly`** — only emit `.d.ts` files; JS bundling handled by esbuild/tsx/vite
- **Project references** — when A depends on B, A's tsconfig lists B in `references`

## Root Scripts

- `pnpm run build` — typecheck + build all packages
- `pnpm run typecheck` — `tsc --build --emitDeclarationOnly`

## Packages

### `artifacts/api-server` (`@workspace/api-server`)
Express 5 API server. Routes in `src/routes/`. Depends on `@workspace/db`, `@workspace/api-zod`.

### `artifacts/hblab-ops` (`@workspace/hblab-ops`)
React + Vite frontend. Korean YouTube ops terminal. Zustand store with API + localStorage dual persistence.

### `lib/db` (`@workspace/db`)
Drizzle ORM with PostgreSQL. Schema: channels, items, settings tables.
Dev push: `pnpm --filter @workspace/db run push`

### `lib/api-spec` (`@workspace/api-spec`)
OpenAPI 3.1 spec + Orval config. Codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)
Generated Zod schemas from OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)
Generated React Query hooks and fetch client.

### `scripts` (`@workspace/scripts`)
Utility scripts. Run via `pnpm --filter @workspace/scripts run <script>`.
