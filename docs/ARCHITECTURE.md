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
│ infrastructure/ Adapters: persistence, clock, ids             │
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
| `composition/` | all of the above | presentation, app, Next/React | Yes (lint bans Next and React imports) |
| `presentation/`, `app/` | `composition/`, `application/`, `domain/` (types and values, e.g. error guards, `PRIORITIES`, `parseInput`) | `infrastructure/` | No. This is where Next.js lives. |

**Enforcement:** `no-restricted-imports` rules in [`eslint.config.mjs`](../eslint.config.mjs) fail `pnpm lint` on any import that crosses a boundary the wrong way. They cover `@/` aliases, relative `../../` paths and type-only imports. If a rule blocks you, the design is telling you something: add a port; don't loosen the rule.

### Directory map

```
src/
  domain/
    shared/errors.ts                 DomainError, ValidationError, NotFoundError, ConflictError + is* guards
    task/task.ts                     Task (4 attributes), PRIORITIES (allowed values; display order only), createTask(), toTaskKey()
    task/ordering.ts                 PRIORITY_RANK, STATUS_RANK, comparators, isOverdue (pure rules: NFR-04, D-03, D-04, D-10, D-16)
    task/lifecycle.ts                completeTask() (FR-02, D-02)
    tag/tag.ts                       Tag { id, name }, createTag(), toTagKey() (D-12)
  application/
    shared/ports.ts                  Clock (the only source of "now", NFR-01) and IdGenerator (the only source of ids, TD-14)
    shared/request-context.ts        Actor + RequestContext (the auth seam)
    shared/parse-input.ts            Zod -> ValidationError at the boundary; unknown fields keyed by name
    task/task-repository.ts          TaskRepository port (insert, list, atomic update: TD-03)
    task/create-task.ts              FR-01 use case + strict input schema (D-05, D-06)
    task/priority-input.ts           the shared D-05 priority schema and message (FR-01, FR-03)
    task/complete-task.ts            FR-02 use case (update + completeTask)
    task/list-tasks-by-priority.ts   FR-03 use case (D-04, D-05)
    task/get-overdue-tasks.ts        FR-04 use case (Clock read once; D-03, D-10, NFR-04)
    task/list-tasks.ts               list-all, for the UI entry point (not a product requirement)
    tag/tag-repository.ts            TagRepository port: tags and their links to tasks (TD-13)
    tag/create-tag.ts, list-tags.ts, tag-task.ts, list-tasks-by-tag.ts     FR-05 to FR-08 use cases
  infrastructure/
    persistence/task-repository.contract.ts      behaviour every task adapter must pass
    persistence/tag-repository.contract.ts       behaviour every tag adapter must pass
    persistence/in-memory/in-memory-task-repository.ts, in-memory-tag-repository.ts
    system/system-clock.ts           Clock implementation, wired by the container
    system/random-id-generator.ts    IdGenerator implementation (crypto.randomUUID), wired by the container
  composition/
    container.ts                     the ONLY file that picks implementations; buildContainer({ tasks, clock, tags, ids }) for wired tests
    fr-0N-*.test.ts                  wired-use-case tests per requirement (TD-10)
    lint-rules.test.ts               proves the TD-08 and TD-14 lint rules and the composition/ framework ban
    process-wide-store.test.ts       proves an existing store gains a missing repository and keeps its data (§14.7)
  presentation/
    shared/request-context.ts        getRequestContext(): one fixed local actor today
    shared/errors.ts                 core errors -> ActionResult / Problem Details / HTTP status
    task/task-view.ts                TaskView (JSON-safe view model)
    task/queries.ts                  reads for Server Components (all, by priority, overdue)
    task/actions.ts                  Server Actions (create, complete)
    task/http/create.ts              POST /api/tasks handler body (readJsonBody + createTask)
    task/http/query.ts               TD-06 dispatch table for GET /api/tasks
    task/http/complete.ts            PATCH /api/tasks/{title}: path decoding + strict merge-patch body (TD-05)
    task/http/responses.ts           json, collection, problem, withProblemDetails, readJsonBody (TD-07, TD-12)
    task/components/                 TasksSection (server: resolves the view), CreateTaskForm + PendingTasksProvider,
                                     TaskList (neutral "No tasks to show." empty state), TaskRow (Complete button,
                                     tag control), ViewSelector, LocalTime (TD-11), views.ts registry (TD-09),
                                     views/{all,priority,overdue,by-tag}-view.tsx
    tag/tag-view.ts                  TagView (JSON-safe view model)
    tag/http/tags.ts                 /api/tags handlers: strict { title } tagging body, no-query-parameter rule (TD-15, TD-16)
    tag/queries.ts                   reads for Server Components (tags, tasks by tag)
    tag/actions.ts                   Server Actions (createTagAction, tagTaskAction)
    tag/components/                  TagListProvider + tags context (one shared tag list for the section and the rows), TagsSection,
                                     CreateTagForm, TagTaskControl (the on-demand row control, TD-17)
  app/
    page.tsx, layout.tsx             thin: compose presentation components; page passes searchParams down and
                                     renders TasksSection and TagsSection inside one TagListProvider (TD-17 A)
    api/tasks/route.ts               GET (TD-06 queries) and POST; delegates to presentation/task/http
    api/tasks/[title]/route.ts       PATCH (FR-02); delegates to presentation/task/http/complete
    api/tags/route.ts, api/tags/[tagId]/tasks/route.ts   tag routes; delegate to presentation/tag/http
e2e/                                 Playwright user-journey tests (fr-01 to fr-04, fr-05-08-tags-api, fr-05-08-tags-ui,
                                     api-conventions, entry-points, journeys)
docs/ARCHITECTURE.md                 this file
```

## How a request flows

**Read** (rendering `/?view=…`):
`app/page.tsx` passes the `searchParams` promise → `<Suspense>` → `TasksSection` awaits it → `resolveView(view)` (an unknown, missing or repeated `view` falls back to `all`, TD-09) → the view's Server Component (`views/all-view.tsx`) → `presentation/task/queries.getTaskViews()` → `connection()` → `getRequestContext()` → `container.listTasks(ctx)` → `TaskRepository.list()` → `toTaskView()` → `TaskList` / `TaskRow` (client). Due dates render through `<LocalTime>`, whose inline script shows browser-local time before first paint (TD-11).

**Write** (adding a task in the UI):
`CreateTaskForm` adds an optimistic row through `PendingTasksProvider` (`useOptimistic`; only when the view allows it, which today is `all`, §9.2) → `createTaskAction(input)` → `container.createTask(ctx, input)` → `parseInput` (strict shape: priority enum, ISO 8601 due date, unknown fields rejected) → `createTask()` (invariants: title trimmed and non-empty, status PENDING) → `repo.insert()` (atomic uniqueness by `toTaskKey`; `ConflictError` on duplicate) → `refresh()` → returns `ActionResult<TaskView>`.

**HTTP:** route handlers wrap their work in `withProblemDetails`, so anything thrown becomes a Problem response.
- `POST /api/tasks` → `readJsonBody` (malformed JSON is a `400`, whatever the `Content-Type`, TD-12) → the same `container.createTask(ctx, body)` → `201` bare Task, or `400` / `409` / `500` Problem.
- `GET /api/tasks` → `queryTasks(searchParams)`, which matches the exact parameter combination in the TD-06 dispatch table (`{}`, `status=PENDING&priority=…`, `overdue=true`) → the matching use case → `200 { data }`, or `400` listing the supported combinations.
- `PATCH /api/tasks/{title}` → `completeTaskFromHttp` decodes the raw path segment and parses the strict merge-patch body → `container.completeTask(ctx, { title })` → `TaskRepository.update(title, completeTask)` (atomic; TD-03) → `200` Task, or `400` / `404` / `409`. A malformed percent-escape never reaches the handler: Next.js answers with a plain-text `500` (documented limit, TECH-SPEC §8.1).
- `POST /api/tags/{tagId}/tasks` → the strict `{ title }` body is parsed first, and `tagId` comes only from the path → `container.tagTask(ctx, { tagId, title })` → find the tag, find the task by `toTaskKey`, `TagRepository.link(tagId, task.title)` → `201` Task, or `400` / `404` / `409`.
- `GET /api/tags` → any query parameter is a `400` → `container.listTags` → `200 { data }` in creation order.
- `POST /api/tags` → `readJsonBody` → `container.createTag(ctx, body)` (strict `{ name }`; the id comes from the `IdGenerator`) → `TagRepository.insert` (`ConflictError` on a duplicate name ignoring case) → `201` Tag, or `400` / `409`.
- `GET /api/tags/{tagId}/tasks` → any query parameter is a `400` → `container.listTasksByTag` → `200 { data }`, PENDING first (D-16), or `404` for an unknown tag.

**Write** (completing a task in the UI): `TaskRow`'s Complete button flips the row optimistically → `completeTaskAction({ title })` → `container.completeTask` → `refresh()`. On an error the row reverts and shows the message.

**Tags in the UI** (TD-17 A, everything on `/`):
- `app/page.tsx` → `<Suspense>` → `TagListProvider` (reads `getTagViews()` and shares it through a client context with the Tags section and every row's tag control) → `TasksSection` and `TagsSection`. On `view=tag`, the by-tag view reads the tags once more for its own picker, which keeps it a self-contained Server Component; the store is in memory, so the extra read is cheap.
- **Create:** `CreateTagForm` ("Tag name", "Create tag") → `createTagAction` → `container.createTag` → `refresh()`. No optimistic UI; field errors are linked with `aria-describedby`.
- **Tag a task:** a row's "Tag task" button opens `TagTaskControl` for that row only (select "Tag", button "Apply tag"; hidden on pending rows and when no tags exist) → `tagTaskAction` → `container.tagTask` → `refresh()`. A conflict or not-found message shows on that row.
- **View:** `/?view=tag&tag={id}` → `views/by-tag-view.tsx` renders its own picker (navigation "Choose a tag") → `getTaskViewsByTag()` → `container.listTasksByTag`. No `tag`: picker only. Unknown `tag`: picker, no list, message.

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
Core code throws `DomainError` subclasses that carry a stable `code`. `presentation/shared/errors.ts` maps them, once, into both shapes:
- **Server Actions** get `ActionResult`: `{ ok: false, error: { code, message, fieldErrors? } }`.
- **The HTTP API** gets RFC 9457 Problem Details (`application/problem+json`, TD-07): `{ type: "about:blank", title, status, detail, code, errors? }`. `errors` holds per-field messages and is omitted when there are none.

| Error | `code` | HTTP | UI |
|---|---|---|---|
| `ValidationError` | `VALIDATION_ERROR` | 400 | field message. Unknown fields are reported under their own name ("Unknown field."); malformed JSON has detail "Request body must be valid JSON." and no `errors`. |
| `NotFoundError` | `NOT_FOUND` | 404 | message |
| `ConflictError` | `CONFLICT` | 409 | message (duplicate title; already complete, FR-02; duplicate tag name, FR-05; task already tagged, FR-07) |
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
| Adapter contract | `src/infrastructure/persistence/*.contract.ts` | Behaviour **every** storage adapter must have: attribute round-trip, duplicate rejection by identity (FR-01), copy semantics (NFR-03), insertion order, atomic `update` (TD-03). The tag contract adds name uniqueness, links compared through `toTaskKey`, and the duplicate-id `Error` (TD-13). A new adapter is ready for cut-over only when it passes unchanged. | Vitest |
| Wired use case (TD-10) | `src/composition/*.test.ts` | Use cases built through `buildContainer({ tasks, clock, tags, ids })` with the in-memory adapters, a fixed clock and a fixed id sequence | Vitest |
| Lint rules | `src/composition/lint-rules.test.ts` | Lints planted source with the project config to prove a rule fires (TD-08 clock ban, TD-14 random-id ban, composition framework ban) | Vitest + ESLint API |
| User journey (E2E) | `e2e/*.spec.ts` | What a user does, end to end, against a production build, including API/UI parity. `journeys.spec.ts` holds the cross-feature journeys (FR-02 with FR-03, FR-04 and FR-08). | Playwright |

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
1. Add `infrastructure/persistence/<db>/<db>-task-repository.ts` implementing `TaskRepository`. Put a unique index on the task key and map its violation to `ConflictError`. Implement `update` as a transaction (`SELECT … FOR UPDATE`, TD-03).
2. Do the same for `TagRepository`: a tags table with a unique index on the name key, and a links table `(tag_id, task_title)` with a unique index on `(tag_id, task key)` (TD-13).
3. Run both contract suites (`task-repository.contract.ts`, `tag-repository.contract.ts`) against the new adapters until they pass.
4. Change `buildRepositories()` in `composition/container.ts`, optionally behind an env flag for a staged cut-over.
5. Nothing in `domain/`, `application/` or `presentation/` should change. If something has to, the port leaked, so fix the port.

### Extract a standalone backend
Copy `domain/` and `application/` as-is, along with `infrastructure/` as needed. Write a new composition root plus an HTTP or RPC adapter (Hono, Fastify, ...). Next.js then calls that service through an `infrastructure/` adapter implementing the same use-case signatures, or calls the HTTP API directly.

### Add authentication
Implement session resolution in `presentation/shared/request-context.ts`, then introduce ownership as described under [Auth seam](#auth-seam-no-auth-no-ownership). This requires a brief change first, since multiple users are out of scope. Add a `proxy.ts` (formerly middleware) only for route-level redirects; authorization stays in use cases.

## Known limitations (accepted for this iteration)

- **Data is lost on restart.** Storage is process memory.
- **Single instance only.** Two replicas would each have their own data. Move to a real store before scaling out.
- **No auth, no ownership.** Anyone who can reach the server is `local-user`, and all tasks are shared.
- **Fully built, on provisional rules.** FR-01 to FR-08 are built through both entry points (all roadmap waves merged, Dec 4, 2026). Several decisions run on defaults pending product-owner sign-off: ADR-023 to ADR-030, and OQ-01 to OQ-09 in the brief.
- **Very large tag names:** names have no length limit (D-13), but Server Actions reject bodies over 1 MB by default, so a name over about 1 MB can be created through the API and not through the UI (TECH-SPEC R-10, accepted).
- **A malformed percent-escape in `/api/tasks/{title}`** gets the framework's plain-text `500`, not a Problem body (TECH-SPEC §8.1, accepted by the product owner).
- **Provisional rules** are coded in one place each, pending the brief's open questions:
  - title identity (OQ-01, in `toTaskKey`)
  - past due dates allowed at creation (OQ-02)
  - overdue tie-break (OQ-03, in `compareByTitleKey`, applied by FR-04)
  - no title length limit (OQ-04)
  - titles that are exactly `.` or `..` are allowed but can't be completed through the API (OQ-05)
  - tagging twice is a conflict (OQ-06), order within a tag's status groups (OQ-07), unknown tag is not found (OQ-08)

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
| ADR-009 | 2026-12-03 (amended 2026-12-04) | Testing: domain unit + adapter contract (Vitest) and user-journey E2E against a prod build (Playwright). Amended: TECH-SPEC §10 adds input-boundary tests, wired-use-case tests (ADR-020) and lint-rule tests, and tags E2E tests `@new` / `@regression`. | Few high-signal tests; the contract test protects the storage swap | The test levels change again |
| ADR-010 | 2026-12-03 | pnpm; run locally for now; Docker is the preferred deploy target later | No deploy needed yet; avoid Vercel-only features so Docker stays easy | First shared environment is needed |
| ADR-011 | 2026-12-03 | Title is the identity. All comparisons go through one pure domain function, `toTaskKey()`. The repository enforces uniqueness atomically in `insert` and raises `ConflictError` (409). No surrogate id, no stored key. | Matches the brief exactly (4 attributes). One place to change when OQ-01 is decided. Atomic insert avoids check-then-write races under a real DB. | OQ-01 decided, or renaming enters scope (a rename would need a surrogate id) |
| ADR-012 | 2026-12-03 | Due dates are absolute instants: ISO 8601 with an explicit offset at the boundary (D-06), `Date` in the core, ISO UTC strings in view models. The UI converts the browser's local time to an instant before sending. | Avoids "midnight in which timezone?" bugs in overdue logic | Date-only due dates become a requirement |
| ADR-013 | 2026-12-04 | Application operations are **one factory use case per file** (`make<Verb><Noun>`), not a single `TaskService`. New abstractions are added only when they clarify a boundary or serve a real caller. | The product owner's original CLAUDE.md allowed a single service; the merged CLAUDE.md adopts this ADR. FR-02, FR-03 and FR-04 are built as parallel slices (roadmap), and one service file would be a file all three edit at once, so separate files keep them independent. Each use case also gets exactly the ports it needs. | If operations start sharing a lot of private logic (move it into domain functions first), or parallel delivery stops |
| ADR-014 | 2026-12-04 | **TD-01:** severity is an explicit `PRIORITY_RANK: Record<Priority, number>` in `domain/task/ordering.ts`, never the index in `PRIORITIES` or alphabetical order. Signed off by the product owner. | Reads like the requirement (NFR-04); TypeScript forces every priority to have a rank | A priority value is added |
| ADR-015 | 2026-12-04 | **TD-02:** title tie-breaks compare `toTaskKey` by UTF-16 code unit (`compareByTitleKey`), never `localeCompare`. A test pins the current order. Signed off by the product owner. | Deterministic on every machine; matches identity | OQ-01 changes `toTaskKey`, or sorting moves into a database (TD-04) |
| ADR-016 | 2026-12-04 | **TD-06:** `GET /api/tasks` supports exact query-parameter combinations, each backed by one use case, through the dispatch table in `presentation/task/http/query.ts`. Anything else is a `400` listing the supported combinations. Signed off by the product owner. | Honest semantics, no path collisions with task titles | Generic filtering becomes a requirement |
| ADR-017 | 2026-12-04 | **TD-07:** single resources are returned bare, collections as `{ data: [...] }`, errors as RFC 9457 Problem Details with `code` and `errors` extensions. Signed off by the product owner. | Standard error format; room for pagination metadata later | Pagination is added (add members beside `data`) |
| ADR-018 | 2026-12-04 | **TD-08:** ESLint `no-restricted-syntax` bans `Date.now()`, `Date()`, `new Date()` with no arguments and `performance.now()` in `domain/` and `application/`; `lint-rules.test.ts` proves it. Signed off by the product owner. | NFR-01 is a common AI mistake; lint catches what review misses | A clock read hides in a dependency, or a new time API appears |
| ADR-019 | 2026-12-04 | **TD-09:** the UI selects a view with URL search params on `/`. The server resolves `view` through the `views.ts` registry and renders that view's Server Component; unknown values fall back to `all`. Signed off by the product owner. | Shareable URLs; no rules duplicated in the browser (ADR-002) | View switching needs to be instant |
| ADR-020 | 2026-12-04 | **TD-10:** use-case tests are wired tests in `src/composition/*.test.ts`, built with the exported `buildContainer(deps)`, in-memory adapters and fixed ports. No lint exception for `application/` tests. Signed off by the product owner. | Keeps ADR-002 intact; exercises real wiring | Wired tests get slow, or a second adapter needs the same tests |
| ADR-021 | 2026-12-04 | **TD-11:** dates render through `<LocalTime>`: `<time dateTime>` with `suppressHydrationWarning`, plus an inline script that rewrites the text to browser-local time before first paint. Signed off by the product owner. | No hydration mismatch and no flash (the Next.js-documented pattern) | A Content Security Policy is added (the script needs a nonce) |
| ADR-022 | 2026-12-04 | **TD-12:** no media-type check. POST and PATCH bodies are parsed as JSON whatever the `Content-Type`; malformed JSON is a `400`, never a `500`. Signed off by the product owner. | Simple and consistent; nothing in the brief asks for `415` | Clients need strict HTTP semantics |
| ADR-023 | 2026-12-04 | **TD-03:** completing is an atomic `TaskRepository.update(title, change)`. `change` gets a copy; if it throws, nothing is written; an identity change is a plain `Error`. **Default, pending sign-off.** | No check-then-write race; the rule stays in the domain (`completeTask`) | A database adapter is added (implement as a transaction) |
| ADR-024 | 2026-12-04 | **TD-04:** filtering and sorting run in use cases over `list()`, using only `domain/task/ordering.ts` (FR-03, FR-04, FR-08). **Default, pending sign-off.** | One implementation of every rule; adapters stay tiny | More than about 10k tasks, or p95 above 100 ms (TECH-SPEC §3.3) |
| ADR-025 | 2026-12-04 | **TD-05:** `PATCH /api/tasks/{title}` with `{ "status": "COMPLETE" }`; the title is a percent-encoded path segment, decoded once in `presentation/task/http/complete.ts`. Documented limits: `.` and `..`, oversized titles (`431`), unencoded `/`, and malformed escapes (framework `500`, accepted by the product owner). **Default, pending sign-off** (the malformed-escape limit is signed off). | Standard REST (D-11) | OQ-04 or OQ-05 decided, or a framework change lets the handler see malformed escapes |
| ADR-026 | 2026-12-04 | **TD-13:** task–tag links are records `(tagId, task title as stored)` behind the `TagRepository` port, compared through `toTaskKey`. No derived key is stored (ADR-011). **Default, pending sign-off.** | Task and Tag stay unchanged (D-12); maps to a join table | Links get a lifecycle of their own (split the port) |
| ADR-027 | 2026-12-04 | **TD-14:** tag ids come from an injected `IdGenerator` (`randomIdGenerator` uses `crypto.randomUUID()`). Lint bans random-id calls and imports (`crypto`, `uuid`, `nanoid`) in `domain/` and `application/`, merged into the existing boundary rule. **Default, pending sign-off.** | Deterministic tests; mirrors the `Clock` | Randomness hides in an allowed dependency |
| ADR-028 | 2026-12-04 | **TD-15:** tagging is `POST /api/tags/{tagId}/tasks` with a strict `{ title }` body, parsed before the use case; `tagId` comes only from the path. **Default, pending sign-off.** | Every title works (no path limits); a body can't override the path | OQ-06 decided "accept" (idempotent tagging) |
| ADR-029 | 2026-12-04 | **TD-16:** a tag's tasks are `GET /api/tags/{tagId}/tasks`; any query parameter is a `400`. **Default, pending sign-off.** | Same resource as tagging; `404` for an unknown tag is natural | Tag queries need combining with other filters |
| ADR-030 | 2026-12-04 | **TD-17:** the tags UI lives on `/`: a Tags section, a `view=tag` view registered in the TD-09 registry (`optimisticCreate: false`), and an on-demand "Tag task" control per row. One `TagListProvider` inside the page's `<Suspense>` shares the tag list with the section and the rows (the by-tag view reads it again for its picker). Rows don't show their tags (OQ-09 default). **Default, pending sign-off.** | One page like every other operation; names render once, not per row (R-10) | OQ-09 decided "show", or tags need their own page |

## Open questions

Product open questions live in [`BRIEF.md`](product/BRIEF.md#open-questions) (OQ-01 to OQ-09). Technical ones:

- Pagination strategy once lists grow. Cursor-based is recommended; the repository port would need to change.
