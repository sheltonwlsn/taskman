# Architecture

> Living document. Every significant design decision is recorded in the
> [Decision log](#decision-log). If code and this document disagree, fix one of them in the same PR.

## Goals

We are building a task manager to **create, manage and query tasks**. The first users are internal.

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
│ infrastructure/ Adapters: persistence, clock, id generation   │
├──────────────────────────────────────────────────────────────┤
│ application/    Use cases, ports (interfaces), input parsing  │
├──────────────────────────────────────────────────────────────┤
│ domain/         Entities, invariants, domain errors           │
└──────────────────────────────────────────────────────────────┘
          each layer may import only from layers below it
```

| Layer | May import | Must NOT import | Framework-agnostic? |
|---|---|---|---|
| `domain/` | nothing but itself | everything else, **including any npm package** | Yes. Pure TypeScript. |
| `application/` | `domain/`, framework-agnostic libs (`zod`) | infrastructure, composition, presentation, app, Next/React | Yes |
| `infrastructure/` | `application/`, `domain/`, Node built-ins, drivers | composition, presentation, app, Next/React | Yes |
| `composition/` | all of the above | presentation, app | Yes (it has no Next imports) |
| `presentation/`, `app/` | `composition/`, `application/` (types), `domain/` (types) | `infrastructure/` | No. This is where Next.js lives. |

**Enforcement:** `no-restricted-imports` rules in [`eslint.config.mjs`](../eslint.config.mjs) fail `pnpm lint` on any import that crosses a boundary the wrong way. They cover `@/` aliases, relative `../../` paths and type-only imports. If a rule blocks you, the design is telling you something: add a port; don't loosen the rule.

### Directory map

```
src/
  domain/
    shared/errors.ts                 DomainError, ValidationError, NotFoundError + is* guards
    task/task.ts                     Task entity + createTask() factory (invariants)
  application/
    shared/ports.ts                  Clock, IdGenerator
    shared/request-context.ts        Actor + RequestContext (the auth seam)
    shared/parse-input.ts            Zod -> ValidationError at the boundary
    task/task-repository.ts          TaskRepository port
    task/create-task.ts              use case (makeCreateTask)
    task/list-tasks.ts               use case (makeListTasks)
  infrastructure/
    persistence/task-repository.contract.ts      behaviour every adapter must pass
    persistence/in-memory/in-memory-task-repository.ts
    system/system-clock.ts, system/uuid-generator.ts
  composition/
    container.ts                     the ONLY file that picks implementations
  presentation/
    shared/request-context.ts        getRequestContext(): single fixed user today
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
`app/page.tsx` → `<Suspense>` → `TasksSection` → `presentation/task/queries.getTaskViews()` → `connection()` → `getRequestContext()` → `container.listTasks(ctx)` → `TaskRepository.listByOwner(actor.id)` → `toTaskView()` → `TasksPanel` (client).

**Write** (adding a task in the UI):
`TasksPanel` adds an optimistic row (`useOptimistic`) → `createTaskAction(input)` → `container.createTask(ctx, input)` → `parseInput` (shape) → `createTask()` (invariants) → `repo.save()` → `refresh()` → returns `ActionResult<TaskView>`.

**Write** (over HTTP): `POST /api/tasks` → the same `container.createTask(ctx, body)` → `201` / `400` / `500`.

## Core mechanisms

### Use cases are factories over ports
`makeCreateTask({ tasks, clock, ids })` returns `(ctx, input) => Promise<Task>`. Use cases:
- receive **all** side effects (storage, time, ids) as ports, so they are deterministic and testable;
- accept `unknown` input and parse it themselves, so every adapter gets the same validation for free;
- take a `RequestContext` as the first argument (see auth below).

### Validation is split by responsibility
- **Application** (Zod, `parseInput`): is the input the right *shape*? Untrusted data stops here.
- **Domain** (`createTask`): does it satisfy the *business rules*? Examples: title is trimmed, not blank, and at most 200 characters.
- **Client** checks nothing beyond UX nicety. The server is the single source of truth.

Both kinds of failure surface as one `ValidationError` with `fieldErrors`, so adapters handle exactly one shape.

### Error model
Core code throws `DomainError` subclasses that carry a stable `code`. `presentation/shared/errors.ts` maps them:

| Error | `code` | HTTP | UI |
|---|---|---|---|
| `ValidationError` | `VALIDATION_ERROR` | 400 | field message |
| `NotFoundError` | `NOT_FOUND` | 404 | message |
| anything else | `INTERNAL_ERROR` | 500 | generic message, details logged server-side only |

**Use the `isValidationError()`-style guards, never `instanceof`.** See [ADR-008](#decision-log).

### Auth seam (no auth yet)
Every use case takes a `RequestContext { actor }`, and every repository read is scoped by `ownerId`. Today `presentation/shared/request-context.ts` always returns the fixed actor `local-user`. Adding auth means resolving the session in that one function. Use cases, repositories and tests already behave per-user. The repository contract test checks that one owner never sees another's tasks.

### View models
The UI and API receive `TaskView` (plain JSON, ISO date strings), never domain entities. Domain refactors therefore don't silently change the public API, and data crosses the server/client boundary without surprises.

## Next.js specifics (v16.5, App Router)

- **`cacheComponents` is on.** Any read from the store must call `await connection()` and render inside `<Suspense>`. Otherwise the in-memory read finishes at `next build` time and gets frozen into static HTML. `/` builds as a *partial prerender*: a static shell with the task list streamed per request.
- **Mutations call `refresh()`** after writing so the router re-renders with fresh data. When a real cache is introduced (`"use cache"` + `cacheTag`), switch to `updateTag()`.
- **Bundles are separate.** Pages, route handlers and Server Actions are bundled independently, so module-level singletons and classes can exist **more than once per process**. As a result:
  - Only the store's *data* is process-wide (`globalThis.__taskManagerRepos` in `composition/container.ts`). Use cases are rebuilt per bundle.
  - Error detection uses a `Symbol.for()` brand, not `instanceof`.
- **Server Actions are not a public API.** They're for our own UI only. External consumers use `app/api/*` route handlers.
- Read the bundled docs in `node_modules/next/dist/docs/` before using a Next API. See `AGENTS.md`.

## Testing strategy

Few tests, each one able to catch a real regression. No tests written just for coverage.

| Level | Where | Purpose | Tool |
|---|---|---|---|
| Domain unit | `src/domain/**/*.test.ts` | Invariants and edge cases (blank, trimming, boundary lengths) | Vitest |
| Adapter contract | `src/infrastructure/persistence/*.contract.ts` | Behaviour **every** storage adapter must have: owner isolation, ordering, copy semantics, upsert. A new adapter is ready for cut-over only when it passes unchanged. | Vitest |
| User journey (E2E) | `e2e/*.spec.ts` | What a user does, end to end, against a production build, including API/UI parity | Playwright |

Use-case unit tests get added when a use case has branching logic worth isolating; plain pass-through use cases are covered by E2E. The upcoming spec will define the **regression** (existing behaviour must not break) and **non-regression** (new behaviour works) E2E suites. Tag them so CI can run them separately (`@regression`, `@new`).

E2E tests share one in-memory store per run. Each test creates its own data (unique titles) and must never assume the list is empty.

## Playbooks

### Add a use case
1. Add or extend the entity and its invariants in `domain/` (with a unit test if there is a rule).
2. Add `application/<feature>/<verb>-<noun>.ts` with `make<Verb><Noun>(deps)`. Extend the port if storage needs a new capability, and add that capability to the **contract test**.
3. Wire it in `composition/container.ts`.
4. Expose it through `presentation/` (a Server Action or query) and, if external callers need it, `app/api/`.
5. Cover the user journey in `e2e/`.

### Swap in a real database
1. Add `infrastructure/persistence/<db>/<db>-task-repository.ts` implementing `TaskRepository`.
2. Run `describeTaskRepositoryContract("<Db>TaskRepository", ...)` against it until it passes.
3. Change `buildRepositories()` in `composition/container.ts`, optionally behind an env flag for a staged cut-over.
4. Nothing in `domain/`, `application/` or `presentation/` should change. If something has to, the port leaked, so fix the port.

### Extract a standalone backend
Copy `domain/` and `application/` as-is, along with `infrastructure/` as needed. Write a new composition root plus an HTTP or RPC adapter (Hono, Fastify, ...). Next.js then calls that service through an `infrastructure/` adapter implementing the same use-case signatures, or calls the HTTP API directly.

### Add authentication
Implement session resolution in `presentation/shared/request-context.ts`. Add a `proxy.ts` (formerly middleware) only for route-level redirects; authorization stays in use cases.

## Known limitations (accepted for this iteration)

- **Data is lost on restart.** Storage is process memory.
- **Single instance only.** Two replicas would each have their own data. Move to a real store before scaling out.
- **No auth.** Anyone who can reach the server is `local-user`.
- **The Task model is a placeholder** (`id`, `ownerId`, `title`, `status`, timestamps), just enough to prove the layers end to end. The spec defines the real one.

## Decision log

| # | Date | Decision | Why | Revisit when |
|---|---|---|---|---|
| ADR-001 | 2026-12-03 | Single Next.js (App Router) app; no separate backend | Fastest path to an internal demo; the layering keeps extraction cheap | A second client needs the API at scale, or the backend needs a different runtime |
| ADR-002 | 2026-12-03 | Pragmatic Clean Architecture: domain / application / infrastructure / composition / presentation, enforced by ESLint | Portability and low debt; boundaries enforced by tooling, not by memory | Never loosen without a new ADR |
| ADR-003 | 2026-12-03 | In-memory persistence behind a `TaskRepository` port, with no DB or ORM | Ship fast; the port + contract test make the later swap a cut-over, not a rewrite | Data must survive restarts, or we need more than one instance |
| ADR-004 | 2026-12-03 | No auth; `RequestContext.actor` threaded through every use case, with per-owner scoping in repositories | Single user today, multi-user later without touching use cases | Before any non-internal or multi-user access |
| ADR-005 | 2026-12-03 | Server Actions for our UI; route handlers (`/api/*`) for external callers; both are thin adapters over the same use cases | Server Actions aren't a stable public contract | — |
| ADR-006 | 2026-12-03 | Zod in the application layer only; domain has zero dependencies | Zod is framework-agnostic; the domain should be copyable anywhere | — |
| ADR-007 | 2026-12-03 | Tailwind only, no component library; optimistic UI via React `useOptimistic` | Keep the UI simple and dependency-light | Design system needs emerge |
| ADR-008 | 2026-12-03 | Process-wide state lives in `globalThis` (data only); error detection uses `Symbol.for` brands, not `instanceof` | Next bundles routes separately. A shared container caused API validation errors to return 500 (caught by the E2E regression test). | Moving to a real DB (the shared state becomes a connection pool) |
| ADR-009 | 2026-12-03 | Testing: domain unit + adapter contract (Vitest) and user-journey E2E against a prod build (Playwright) | Few high-signal tests; the contract test protects the storage swap | Spec defines regression / non-regression suites |
| ADR-010 | 2026-12-03 | pnpm; run locally for now; Docker is the preferred deploy target later | No deploy needed yet; avoid Vercel-only features so Docker stays easy | First shared environment is needed |

## Open questions (for the spec)

- The real Task model: fields, status workflow (fixed list or user-defined), subtasks, tags.
- What "query" means: filters and sort, text search, saved views, natural language.
- KPIs for the internal demo.
- Pagination strategy once lists grow (cursor-based recommended; the port would need to change).
