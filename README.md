# Task Manager

Create, manage and query tasks. Next.js 16 (App Router), TypeScript, Tailwind, in-memory storage.

Architecture, layer rules and the decision log: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Getting started

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm lint` | ESLint, including architecture boundary rules |
| `pnpm typecheck` | Generate route types + `tsc --noEmit` |
| `pnpm test` | Unit + contract tests (Vitest) |
| `pnpm test:e2e` | User-journey tests (Playwright, builds and serves on :3100) |
| `pnpm check` | lint + typecheck + unit tests: run before every PR |

First E2E run on a new machine: `pnpm exec playwright install chromium`.

## HTTP API

| Method | Path | Body | Responses |
|---|---|---|---|
| `GET` | `/api/tasks` | – | `200 { data: TaskView[] }` |
| `POST` | `/api/tasks` | `{ "title": string }` | `201 { data: TaskView }`, `400 { error }` |

Data is in-memory: it resets when the server restarts.
