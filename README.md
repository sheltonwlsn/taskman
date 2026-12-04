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
| `GET` | `/api/tasks` | – | `200 { data: Task[] }`: all tasks, insertion order. `400` for any other parameter combination. |
| `GET` | `/api/tasks?status=PENDING&priority={p}` | – | `200 { data: Task[] }`: PENDING tasks of that priority, due date first, no due date last, then title (FR-03). `400` names HIGH, MEDIUM, LOW for an invalid priority. |
| `GET` | `/api/tasks?overdue=true` | – | `200 { data: Task[] }`: PENDING tasks due strictly before now, HIGH first, then due date, then title (FR-04). `400` for any other parameter combination. |
| `POST` | `/api/tasks` | `{ "title": string, "priority": "HIGH" \| "MEDIUM" \| "LOW", "dueDate"?: ISO 8601 with offset \| null }` | `201 Task`; `400` invalid input, unknown field or malformed JSON; `409` duplicate title |
| `PATCH` | `/api/tasks/{title}` (title `encodeURIComponent`-ed) | `{ "status": "COMPLETE" }` | `200 Task`; `400` any other field or status, or no body; `404` unknown title; `409` already complete (FR-02) |
| `GET` | `/api/tags` | – | `200 { data: Tag[] }`, creation order (FR-06); `400` for any query parameter |
| `POST` | `/api/tags` | `{ "name": string }` | `201 Tag`; `400` missing or blank name, unknown field or malformed JSON; `409` duplicate name, ignoring case (FR-05) |
| `POST` | `/api/tags/{tagId}/tasks` | `{ "title": string }` | `201 Task`; `400` missing or blank title, any other field (including `tagId`) or malformed JSON; `404` unknown tag or task; `409` already tagged (FR-07) |
| `GET` | `/api/tags/{tagId}/tasks` | – | `200 { data: Task[] }`: tagged tasks, PENDING first (FR-08); `400` for any query parameter; `404` unknown tag |

`Task` = `{ title, priority, dueDate: string \| null, status: "PENDING" \| "COMPLETE" }`. `Tag` = `{ id, name }`; the id is generated and opaque. Errors are [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) Problem Details (`application/problem+json`) with a `code` (`VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`) and, for invalid input, `errors` (field name → messages). Requirements: [docs/product/BRIEF.md](docs/product/BRIEF.md).

Data is in-memory: it resets when the server restarts.
