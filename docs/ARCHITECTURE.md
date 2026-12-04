# Architecture

> Living document. Every significant design decision is recorded in the
> [Decision log](#decision-log). The body describes the architecture **as built**, plus the rules
> every change must follow. The **target** design for unbuilt features lives in `docs/specs/TECH-SPEC.md`
> and `docs/roadmap/DELIVERY-ROADMAP.md`; a gap between those and this file is expected, not drift.
> During parallel delivery, only the orchestrator's doc-sync step edits this file (roadmap §4).

## Goals

We are building a task manager to **create, manage and query tasks**. The first users are internal. Product requirements (`FR-##`, `NFR-##`) and product decisions (`D-##`) live in [`docs/product/BRIEF.md`](product/BRIEF.md). This document covers how we build them.

| Goal | What it means here, concretely |
|---|---|
| Ship fast, prove value | One deployable Next.js app, no separate services, in-memory storage. |
| Iterate safely | Every change lands as a small, spec-driven PR with tests that catch regressions in user journeys. |
| Low technical debt | Business rules live in one place, dependencies point one way, and lint enforces the boundaries. |
| **Scalable** | Moving to multiple users and a real database means writing new adapters, not rewriting the core. |
| **Portable** | Storage can be swapped in `infrastructure/` without touching application code. Domain and application logic can move out of Next.js into a standalone backend unchanged. |
| **Extensible** | New surfaces (HTTP API, CLI, MCP server for agents, mobile) reuse the same use cases. |

**Non-goals for now:** authentication, a database, multi-instance deployment, realtime and offline support.

## Layers

The codebase is a pragmatic Clean Architecture. **Dependencies only point inward.**

```
┌──────────────────────────────────────────────────────────────┐
│ app/            Next.js routing: pages, layouts, route handlers│
│ presentation/   Server Actions, queries, components, view models│
├──────────────────────────────────────────────────────────────┤
│ composition/    Composition root: wires adapters to ports     │
├──────────────────────────────────────────────────────────────┤
│ infrastructure/ Adapters: persistence, clock                  │
├──────────────────────────────────────────────────────────────┤
│ application/    Use cases, ports (interfaces), input parsing  │
├──────────────────────────────────────────────────────────────┤
│ domain/         Entities, invariants, domain errors           │
└──────────────────────────────────────────────────────────────┘
          each layer may import only from layers below it
```

| Layer | May import | Must NOT import | Framework-agnostic? |
|---|---|---|---|
| `domain/` | nothing but itself | everything else, **including any npm package** (lint: only relative and `@/domain/` imports pass) | Yes. Pure TypeScript. |
| `application/` | `domain/`, framework-agnostic libs (`zod`) | infrastructure, composition, presentation, app, Next/React | Yes |
| `infrastructure/` | `application/`, `domain/`, Node built-ins, drivers | composition, presentation, app, Next/React | Yes |
| `composition/` | all of the above | presentation, app | Yes (it has no Next imports) |
| `presentation/`, `app/` | `composition/`, `application/`, `domain/` (types and values, e.g. error guards, `PRIORITIES`, `parseInput`) | `infrastructure/` | No. This is where Next.js lives. |

**Enforcement:** `no-restricted-imports` rules in [`eslint.config.mjs`](../eslint.config.mjs) fail `pnpm lint` on any import that crosses a boundary the wrong way. They cover `@/` aliases, relative `../../` paths and type-only imports. If a rule blocks you, the design is telling you something: add a port; don't loosen the rule.

### Directory map

```
src/
  domain/
    shared/errors.ts                 DomainError, ValidationError, NotFoundError, ConflictError + is* guards
    task/task.ts                     Task (4 attributes), PRIORITIES (severity order), createTask(), toTaskKey()
  application/
    shared/ports.ts                  Clock (the only source of "now", NFR-01)
    shared/request-context.ts        Actor + RequestContext (the auth seam)
    shared/parse-input.ts            Zod -> ValidationError at the boundary
    task/task-repository.ts          TaskRepository port (insert, list)
    task/create-task.ts              FR-01 use case + input schema (D-05, D-06)
    task/list-tasks.ts               list-all, for the UI entry point (not a product requirement)
  infrastructure/
    persistence/task-repository.contract.ts      behaviour every adapter must pass
    persistence/in-memory/in-memory-task-repository.ts
    system/system-clock.ts           Clock implementation (not wired yet; PR-00a wires it)
  composition/
    container.ts                     the ONLY file that picks implementations
  presentation/
    shared/request-context.ts        getRequestContext(): one fixed local actor today
    shared/errors.ts                 core errors -> ActionResult / HTTP status
    task/task-view.ts                TaskView (JSON-safe view model)
    task/queries.ts                  reads for Server Components
    task/actions.ts                  Server Actions (writes)
    task/components/                 TasksSection (server), TasksPanel (client)
  app/
    page.tsx, layout.tsx             thin: compose presentation components
    api/tasks/route.ts               HTTP adapter over the same use cases
e2e/                                 Playwright user-journey tests
docs/ARCHITECTURE.md                 this file
```

## How a request flows

**Read** (rendering `/`):
`app/page.tsx` → `<Suspense>` → `TasksSection` → `presentation/task/queries.getTaskViews()` → `connection()` → `getRequestContext()` → `container.listTasks(ctx)` → `TaskRepository.list()` → `toTaskView()` → `TasksPanel` (client).

**Write** (adding a task in the UI):
`TasksPanel` adds an optimistic row (`useOptimistic`) → `createTaskAction(input)` → `container.createTask(ctx, input)` → `parseInput` (shape: priority enum, ISO 8601 due date) → `createTask()` (invariants: title trimmed and non-empty, status PENDING) → `repo.insert()` (atomic uniqueness by `toTaskKey`; `ConflictError` on duplicate) → `refresh()` → returns `ActionResult<TaskView>`.

**Write** (over HTTP): `POST /api/tasks` → the same `container.createTask(ctx, body)` → `201` / `400` / `409` / `500`.

## Core mechanisms

### Use cases are factories over ports
`makeCreateTask({ tasks })` returns `(ctx, input) => Promise<Task>`. Use cases:
- receive **all** side effects (storage, time) as ports, so they are deterministic and testable. "Now" only ever comes from the `Clock` port (NFR-01);
- accept `unknown` input and parse it themselves, so every adapter gets the same validation for free;
- take a `RequestContext` as the first argument (see auth below).

### Validation is split by responsibility
- **Application** (Zod, `parseInput`): is the input the right *shape*? Untrusted data stops here. Examples: priority is exactly `HIGH`/`MEDIUM`/`LOW` (D-05), and the due date is ISO 8601 with an offset (D-06).
- **Domain** (`createTask`, `toTaskKey`): does it satisfy the *business rules*? Examples: the title is trimmed and not blank, and identity is compared through `toTaskKey`.
- **Repository** (`insert`): uniqueness, enforced atomically at write time (FR-01). A check-then-write in a use case would race under a real database.
- **Client** checks nothing beyond UX nicety. The server is the single source of truth.

Both kinds of failure surface as one `ValidationError` with `fieldErrors`, so adapters handle exactly one shape.

### Error model
Core code throws `DomainError` subclasses that carry a stable `code`. `presentation/shared/errors.ts` maps them:

| Error | `code` | HTTP | UI |
|---|---|---|---|
| `ValidationError` | `VALIDATION_ERROR` | 400 | field message |
| `NotFoundError` | `NOT_FOUND` | 404 | message |
| `ConflictError` | `CONFLICT` | 409 | message (duplicate title; already complete, from FR-02) |
| anything else | `INTERNAL_ERROR` | 500 | generic message, details logged server-side only |

**Use the `isValidationError()`-style guards, never `instanceof`.** See [ADR-008](#decision-log).

### Auth seam (no auth, no ownership)
Tasks have no owner (BRIEF D-09). Every use case still takes a `RequestContext { actor }` as its first argument, named `_ctx` while nothing reads it. Today `presentation/shared/request-context.ts` always returns the fixed actor `local-user`.

When users arrive:
1. Resolve the session in that one function.
2. Add ownership to the Task and repository: an `ownerId` field, plus per-owner scoping and uniqueness.
3. Add owner isolation to the repository contract test.

No use case signature changes.

### Task identity
The title is the identifier (BRIEF task model). Every title comparison, including uniqueness, lookup and map keys, goes through `toTaskKey()` in `domain/task/task.ts`. The rule is provisional (D-01: trim, then lowercase) and under discussion (OQ-01, for example kebab-case keys). Whatever is decided changes that one function. The title is displayed exactly as entered, so no translation layer is needed.

### View models
The UI and API receive `TaskView` (plain JSON, ISO date strings), never domain entities. Domain refactors therefore don't silently change the public API, and data crosses the server/client boundary without surprises.

## Next.js specifics (v16.5, App Router)

- **`cacheComponents` is on.** Any read from the store must call `await connection()` and render inside `<Suspense>`. Otherwise the in-memory read finishes at `next build` time and gets frozen into static HTML. `/` builds as a *partial prerender*: a static shell with the task list streamed per request.
- **Server Actions call `refresh()`** after writing so the router re-renders with fresh data. Route handlers must not, because `refresh()` throws outside Server Actions. When a real cache is introduced (`"use cache"` + `cacheTag`), switch to `updateTag()`.
- **Bundles are separate.** Pages, route handlers and Server Actions are bundled independently, so module-level singletons and classes can exist **more than once per process**. As a result:
  - Only the store's *data* is process-wide (`globalThis.__taskManagerRepos` in `composition/container.ts`). Use cases are rebuilt per bundle.
  - Error detection uses a `Symbol.for()` brand, not `instanceof`.
- **Server Actions are not a public API.** They're for our own UI only. External consumers use `app/api/*` route handlers.
- Read the bundled docs in `node_modules/next/dist/docs/` before using a Next API. See `AGENTS.md`.

## Testing strategy

Few tests, each one able to catch a real regression. No tests written just for coverage.

| Level | Where | Purpose | Tool |
|---|---|---|---|
| Domain unit | `src/domain/**/*.test.ts` | Invariants and edge cases (blank title, trimming, invalid date, identity rule) | Vitest |
| Input boundary | `src/application/**/*.test.ts` | Parsing edge cases that are classic bugs (timezone offsets, date-only values, priority casing) | Vitest |
| Adapter contract | `src/infrastructure/persistence/*.contract.ts` | Behaviour **every** storage adapter must have: attribute round-trip, duplicate rejection by identity (FR-01), copy semantics (NFR-03), insertion order. A new adapter is ready for cut-over only when it passes unchanged. | Vitest |
| Wired use case (planned, TD-10) | `src/composition/*.test.ts` | Use cases built through `buildContainer({ tasks, clock })` with the in-memory adapter and a fixed clock | Vitest |
| User journey (E2E) | `e2e/*.spec.ts` | What a user does, end to end, against a production build, including API/UI parity | Playwright |

Which criterion is tested at which level is set per requirement in [`TECH-SPEC.md` §10](specs/TECH-SPEC.md). E2E tests are tagged `@regression` (shipped behaviour) or `@new` (this PR), so CI can run them separately. Every test names its requirement IDs (see `CLAUDE.md`).

E2E tests share one in-memory store per run. Each test creates its own data (unique titles) and must never assume the list is empty.

## Playbooks

### Add a use case
1. Add or extend the entity and its invariants in `domain/` (with a unit test if there is a rule).
2. Add `application/<feature>/<verb>-<noun>.ts` with `make<Verb><Noun>(deps)`. Extend the port if storage needs a new capability, and add that capability to the **contract test**.
3. Wire it in `composition/container.ts`.
4. Expose it through `presentation/` (a Server Action or query) and, if external callers need it, `app/api/`.
5. Cover the user journey in `e2e/`.

### Swap in a real database
1. Add `infrastructure/persistence/<db>/<db>-task-repository.ts` implementing `TaskRepository`. Put a unique index on the task key and map its violation to `ConflictError`.
2. Run `describeTaskRepositoryContract("<Db>TaskRepository", ...)` against it until it passes.
3. Change `buildRepositories()` in `composition/container.ts`, optionally behind an env flag for a staged cut-over.
4. Nothing in `domain/`, `application/` or `presentation/` should change. If something has to, the port leaked, so fix the port.

### Extract a standalone backend
Copy `domain/` and `application/` as-is, along with `infrastructure/` as needed. Write a new composition root plus an HTTP or RPC adapter (Hono, Fastify, ...). Next.js then calls that service through an `infrastructure/` adapter implementing the same use-case signatures, or calls the HTTP API directly.

### Add authentication
Implement session resolution in `presentation/shared/request-context.ts`, then introduce ownership as described under [Auth seam](#auth-seam-no-auth-no-ownership). This requires a brief change first, since multiple users are out of scope. Add a `proxy.ts` (formerly middleware) only for route-level redirects; authorization stays in use cases.

## Known limitations (accepted for this iteration)

- **Data is lost on restart.** Storage is process memory.
- **Single instance only.** Two replicas would each have their own data. Move to a real store before scaling out.
- **No auth, no ownership.** Anyone who can reach the server is `local-user`, and all tasks are shared.
- **Partially built.** The Task model and FR-01 (create) are in place. FR-02 (complete), FR-03 (list by priority) and FR-04 (overdue) are not built yet; the delivery roadmap schedules them.
- **Provisional rules** are coded in one place each, pending the brief's open questions:
  - title identity (OQ-01, in `toTaskKey`)
  - past due dates allowed at creation (OQ-02)
  - overdue tie-break (OQ-03, not built yet)
  - no title length limit (OQ-04)

## Decision log

| # | Date | Decision | Why | Revisit when |
|---|---|---|---|---|
| ADR-001 | 2026-12-03 | Single Next.js (App Router) app; no separate backend | Fastest path to an internal demo; the layering keeps extraction cheap | A second client needs the API at scale, or the backend needs a different runtime |
| ADR-002 | 2026-12-03 | Pragmatic Clean Architecture: domain / application / infrastructure / composition / presentation, enforced by ESLint | Portability and low debt; boundaries enforced by tooling, not by memory | Never loosen without a new ADR |
| ADR-003 | 2026-12-03 | In-memory persistence behind a `TaskRepository` port, with no DB or ORM | Ship fast; the port + contract test make the later swap a cut-over, not a rewrite | Data must survive restarts, or we need more than one instance |
| ADR-004 | 2026-12-03 (amended same day) | No auth and **no ownership**. `RequestContext.actor` is still threaded through every use case. (Originally per-owner scoping in repositories; removed per BRIEF D-09 as out of scope.) | Keep the cheap seam, don't build unrequested multi-user behaviour | Before any multi-user access, which needs a brief change first |
| ADR-005 | 2026-12-03 | Server Actions for our UI; route handlers (`/api/*`) for external callers; both are thin adapters over the same use cases | Server Actions aren't a stable public contract | — |
| ADR-006 | 2026-12-03 | Zod in the application layer only; domain has zero dependencies | Zod is framework-agnostic; the domain should be copyable anywhere | — |
| ADR-007 | 2026-12-03 | Tailwind only, no component library; optimistic UI via React `useOptimistic` | Keep the UI simple and dependency-light | Design system needs emerge |
| ADR-008 | 2026-12-03 | Process-wide state lives in `globalThis` (data only); error detection uses `Symbol.for` brands, not `instanceof` | Next bundles routes separately. A shared container caused API validation errors to return 500 (caught by the E2E regression test). | Moving to a real DB (the shared state becomes a connection pool) |
| ADR-009 | 2026-12-03 | Testing: domain unit + adapter contract (Vitest) and user-journey E2E against a prod build (Playwright) | Few high-signal tests; the contract test protects the storage swap | Spec defines regression / non-regression suites |
| ADR-010 | 2026-12-03 | pnpm; run locally for now; Docker is the preferred deploy target later | No deploy needed yet; avoid Vercel-only features so Docker stays easy | First shared environment is needed |
| ADR-011 | 2026-12-03 | Title is the identity. All comparisons go through one pure domain function, `toTaskKey()`. The repository enforces uniqueness atomically in `insert` and raises `ConflictError` (409). No surrogate id, no stored key. | Matches the brief exactly (4 attributes). One place to change when OQ-01 is decided. Atomic insert avoids check-then-write races under a real DB. | OQ-01 decided, or renaming enters scope (a rename would need a surrogate id) |
| ADR-012 | 2026-12-03 | Due dates are absolute instants: ISO 8601 with an explicit offset at the boundary (D-06), `Date` in the core, ISO UTC strings in view models. The UI converts the browser's local time to an instant before sending. | Avoids "midnight in which timezone?" bugs in overdue logic | Date-only due dates become a requirement |
| ADR-013 | 2026-12-04 | Application operations are **one factory use case per file** (`make<Verb><Noun>`), not a single `TaskService`. New abstractions are added only when they clarify a boundary or serve a real caller. | The product owner's CLAUDE.md allows a single service. But FR-02, FR-03 and FR-04 are built as parallel slices (roadmap), and one service file would be a file all three edit at once, so separate files keep them independent. Each use case also gets exactly the ports it needs. | If operations start sharing a lot of private logic (move it into domain functions first), or parallel delivery stops |

## Open questions

Product open questions live in [`BRIEF.md`](product/BRIEF.md#open-questions) (OQ-01 to OQ-05). Technical ones:

- Pagination strategy once lists grow. Cursor-based is recommended; the repository port would need to change.
