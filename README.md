# Task Manager

Create, manage and query tasks. Next.js 16 (App Router), TypeScript, Tailwind, in-memory storage.

Architecture, layer rules and the decision log: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Getting started

```bash
pnpm install --frozen-lockfile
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
| `pnpm test:e2e` | User-journey tests (Playwright, builds and serves on :3100; override with `E2E_PORT`) |
| `pnpm check` | lint + typecheck + unit tests: run before every PR |

First E2E run on a new machine: `pnpm exec playwright install chromium`.

## HTTP API

Contract: [docs/specs/openapi.yaml](docs/specs/openapi.yaml). Request bodies are parsed as JSON whatever the `Content-Type`.

| Method | Path | Body | Responses |
|---|---|---|---|
| `GET` | `/api/tasks` | – | `200 { data: Task[] }` (all tasks, insertion order); `400` for any query parameters (no filters are supported yet) |
| `POST` | `/api/tasks` | `{ "title": string, "priority": "HIGH" \| "MEDIUM" \| "LOW", "dueDate"?: ISO 8601 with offset \| null }` | `201 Task`; `400` invalid input, unknown field or malformed JSON; `409` duplicate title |

`Task` = `{ title, priority, dueDate: string \| null, status: "PENDING" \| "COMPLETE" }`. Errors are [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) Problem Details (`application/problem+json`) with a `code` (`VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`) and, for invalid input, `errors` (field name → messages). Requirements: [docs/product/BRIEF.md](docs/product/BRIEF.md).

Data is in-memory: it resets when the server restarts.
