# Tech Spec: Task and tag operations (FR-01 to FR-08)

Dec 4, 2026 · **Status: Draft v0.3.4. Everything in this spec is built.** The product owner signed off TD-01, TD-02 and TD-06 to TD-12 (ADR-014 to ADR-022). TD-03 to TD-05 and TD-13 to TD-17 are built on their recommended defaults (ADR-023 to ADR-030, pending sign-off). (See [Changelog](#changelog).)

| | |
|---|---|
| Requirements | [`docs/product/BRIEF.md`](../product/BRIEF.md) v0.4: FR-01 to FR-08, NFR-01 to NFR-04, decisions D-01 to D-17 |
| Architecture | [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md): layers, ADR-001 to ADR-030 |
| API contract | [`docs/specs/openapi.yaml`](openapi.yaml) (OpenAPI 3.1, mirrors §8 and §14.5) |
| Review | [`docs/reviews/tech-spec-review-v0.1.md`](../reviews/tech-spec-review-v0.1.md): independent review of v0.1 and what was done with each finding |
| Scope | All eight operations, through both entry points (web UI and HTTP API). Tags (FR-05 to FR-08) are specified in §14. |

**How to read this.**
- Every section cites the requirement IDs it satisfies.
- Every choice that has real alternatives is a **technical decision (`TD-##`)** with options, trade-offs and a recommendation.
- Once signed off, TDs become ADR rows in `ARCHITECTURE.md`.
- Each FR section (§4 to §7) is written to stand on its own, so it can be handed to one implementer or agent along with §3, §8 and §11. §14 does the same for the tag requirements (FR-05 to FR-08).

---

## 1. Traceability

| Requirement | Spec section | Code today (after Wave 2) | Tests (see §10) |
|---|---|---|---|
| FR-01 Create | §4 | ✅ Built, including the §4 deltas (PR-00b) | ✅ |
| FR-02 Complete | §5 | ✅ Built (PR-01) | ✅ |
| FR-03 List by priority | §6 | ✅ Built (PR-02) | ✅ (journey in PR-04) |
| FR-04 Overdue | §7 | ✅ Built (PR-03) | ✅ (journey in PR-04) |
| FR-05 Create a tag | §14 | ✅ Built (PR-00d, PR-05, PR-06) | ✅ |
| FR-06 List tags | §14 | ✅ Built (PR-05, PR-06) | ✅ |
| FR-07 Tag a task | §14 | ✅ Built (PR-05, PR-06) | ✅ |
| FR-08 List tasks by tag | §14 | ✅ Built (PR-05, PR-06) | ✅ (D-15 journey in PR-04) |
| NFR-01 Injectable time | §3.4, §7, TD-08 | ✅ Clock wired; lint bans clock reads in the core (PR-00a) | ✅ lint test; fixed-clock overdue tests (PR-03) |
| NFR-02 Validation and integrity | §4, §5, §8.4, §14 | ✅ Strict input on every operation; malformed JSON is `400` | ✅ |
| NFR-03 Encapsulation | §3.5, §14 | ✅ Repository and use-case copies | ✅ |
| NFR-04 Logical rigour | §3.1, §7 | ✅ Applied in FR-04 (PR-03) | ✅ |
| D-08 Error handling | §8.3 | ✅ Problem Details (PR-00b) | ✅ |
| D-09 Request context | §5 to §7, §14 (every use case takes `ctx`) | ✅ | n/a |
| D-12 to D-17 Tags | §14 | ✅ Built | ✅ |
| Entry points (BRIEF) | §8, §9, §14.5, §14.6 | ✅ Every operation through both the UI and the API | ✅ |

## 2. Technical decisions requiring sign-off

| ID | Decision | Recommended | Section | Status |
|---|---|---|---|---|
| TD-01 | How severity order is represented | Explicit `PRIORITY_RANK` record | §3.1 | Signed off (ADR-014) |
| TD-02 | How titles are ordered for tie-breaks | Code-unit comparison of `toTaskKey` | §3.1 | Signed off (ADR-015) |
| TD-03 | How "complete" updates storage | Atomic `update(title, change)` on the repository | §3.2 | Default, built (ADR-023) |
| TD-04 | Where filtering and sorting happen | In use cases, over `list()` | §3.3 | Default, built (ADR-024) |
| TD-05 | Resource identity in the API | Title as a percent-encoded path segment, with documented limits | §8.1 | Default, built (ADR-025) |
| TD-06 | How queries are expressed in the API | Exact query-parameter combinations, each backed by a use case | §8.2 | Signed off (ADR-016) |
| TD-07 | Response and error format | Bare resources, collections as `{ data }`, errors as RFC 9457 Problem Details | §8.3 | Signed off (ADR-017) |
| TD-08 | Enforcing NFR-01 | Lint ban on reading the clock in the core | §3.4 | Signed off (ADR-018) |
| TD-09 | How the UI selects a view | URL search params on `/`, rendered on the server | §9.1 | Signed off (ADR-019) |
| TD-10 | Data for use-case tests | Wired-use-case tests in `src/composition/`, so no lint exception | §10.2 | Signed off (ADR-020) |
| TD-11 | Displaying local dates without mismatch or flash | Inline-script pattern from the Next.js guide | §9.3 | Signed off (ADR-021) |
| TD-12 | Checking request media types | None: parse the body as JSON whatever the `Content-Type` | §8.4 | Signed off (ADR-022) |
| TD-13 | Where task–tag links are stored | Link records behind the `TagRepository` port, outside Task and Tag | §14.2 | Default, built (ADR-026) |
| TD-14 | How tag ids are generated | An injected `IdGenerator` port, plus a lint ban on random ids in the core | §14.3 | Default, built (ADR-027) |
| TD-15 | How a task is tagged over HTTP | `POST /api/tags/{tagId}/tasks` with `{ title }` in the body | §14.5 | Default, built (ADR-028) |
| TD-16 | How tasks are listed by tag over HTTP | `GET /api/tags/{tagId}/tasks` | §14.5 | Default, built (ADR-029) |
| TD-17 | Where tags appear in the UI | A Tags section on `/`, a `view=tag` view, and a tag control on each row | §14.6 | Default, built (ADR-030) |

**Product questions raised by this spec** (they affect sign-off; the brief lists who decides each):
- **OQ-02 now decides whether FR-04 can be tested end to end** (§12 R-1).
- **OQ-04 now affects the API**: very long titles can't be completed through `PATCH` (§8.1).
- Titles that are exactly `.` or `..` can't be addressed by URL (§8.1). This is OQ-05 in the brief.

---

## 3. Cross-cutting design

### 3.1 Domain additions (NFR-04, D-02, D-03, D-04, D-10)

The domain gains pure functions only. None of them do I/O or read the clock.

| Function | File | Purpose | Requirement |
|---|---|---|---|
| `completeTask(task): Task` | `domain/task/lifecycle.ts` | Returns a new task with status COMPLETE. Throws `ConflictError` if it's already COMPLETE. | FR-02, D-02 |
| `isOverdue(task, now): boolean` | `domain/task/ordering.ts` | Status is PENDING, due date isn't null, and `dueDate < now` (strictly earlier). | FR-04, D-03 |
| `PRIORITY_RANK`, `compareBySeverity` | `domain/task/ordering.ts` | Severity order | FR-04, NFR-04 |
| `compareByDueDateNullsLast` | `domain/task/ordering.ts` | Earliest first; no due date last | FR-03, FR-04, D-04 |
| `compareByTitleKey` | `domain/task/ordering.ts` | Deterministic tie-break | D-04, D-10 |

FR-03 sorts by due date, then title. FR-04 sorts by severity, then due date, then title. **All of `ordering.ts` is shared, so it's built in the foundation change (§11), before the FRs fan out.**

**TD-01: How severity order is represented**

| Option | Pros | Cons |
|---|---|---|
| A. Index into the `PRIORITIES` tuple | No new code | Severity becomes coupled to the order the values are declared in. Reordering for display silently changes sorting. |
| **B. `PRIORITY_RANK: Record<Priority, number>`** *(recommended)* | Explicit. TypeScript forces every priority to have a rank. Reads exactly like the requirement. | One extra constant. The "sort by index" comment in `task.ts` has to be updated. |
| C. Numeric enum | Compact | Enums leak numbers into JSON and APIs, and add more runtime weirdness than literal unions. |

**TD-02: How titles are ordered for tie-breaks (D-04, D-10)**

| Option | Pros | Cons |
|---|---|---|
| A. `localeCompare()` with default locale | Natural for humans | **Not deterministic**: the result depends on the server's locale and ICU build, so tests can pass locally and fail in CI or Docker. |
| B. `Intl.Collator("en", { sensitivity: "base" })` | Human-friendly and stable across machines | Ties in with OQ-01's Unicode questions, and has no equivalent in a database. |
| **C. Code-unit comparison of `toTaskKey(title)`** *(recommended)* | Deterministic everywhere. Matches identity exactly. | Accented and non-Latin titles sort after `z`. **Not identical in SQL**: Postgres `COLLATE "C"` orders by code point, which differs for emoji and other characters outside the Basic Multilingual Plane, and `lower()` doesn't match JavaScript's `toLowerCase()`. That only matters if TD-04 later moves sorting into the database. **The tie-break is tied to `toTaskKey`**, so if OQ-01 adopts kebab-case keys, D-04 ordering changes with it. A test pins the current ordering so the change can't go unnoticed. |

### 3.2 Repository port evolution (FR-02, NFR-02)

Completing a task is a read-modify-write: find the task by title, check it's PENDING, then store it as COMPLETE.

**TD-03: How "complete" updates storage**

| Option | Pros | Cons |
|---|---|---|
| A. `findByTitle()` then `save()` | Simplest port | **Race condition**: two concurrent completes can both read PENDING and both "succeed", when the second should get a conflict. The brief puts concurrency out of scope, but this would become a silent bug at cut-over to a database. |
| **B. `update(title, change: (task) => Task): Promise<Task>`** *(recommended)* | Atomic per task. The business rule stays in the domain (`change = completeTask`). If `change` throws, nothing is written. A database adapter implements it as a transaction with `SELECT … FOR UPDATE`. Same amount of code as A. | Adapters must honour "nothing is written if `change` throws". The contract test pins this. |
| C. Optimistic concurrency (a version field) | Industry-standard for HTTP | Adds a fifth attribute the brief doesn't define. Overbuild. |

Port after FR-02:

```ts
interface TaskRepository {
  insert(task: Task): Promise<void>;                                     // ConflictError on duplicate key
  list(): Promise<Task[]>;                                               // insertion order, copies
  update(title: string, change: (current: Task) => Task): Promise<Task>; // NotFoundError if absent; atomic; returns a copy
}
```

New contract cases:
- `update` on an unknown title raises `NotFoundError`.
- If `change` throws, its error propagates and stored state is unchanged.
- Lookup uses `toTaskKey`, so case and whitespace variants find the task.
- The returned task is a copy.
- If `change` alters identity (`toTaskKey` of the new title differs), the adapter throws a plain `Error`. That's a programming error, mapped to 500, and stored state is unchanged. Renaming is out of scope, so no domain error exists for it.

### 3.3 Where queries run (FR-03, FR-04)

**TD-04: Where filtering and sorting happen**

| Option | Pros | Cons |
|---|---|---|
| **A. In use cases: `list()`, then domain predicates and comparators** *(recommended)* | All rules live in pure domain functions, unit-tested once. The repository port stays tiny. Every adapter gets identical behaviour for free. | Full scan per query, O(n log n). Fine for in-memory and internal use. Doesn't scale to large datasets. |
| B. Repository methods (`listPendingByPriority`, `listOverdue(now)`) | Uses database indexes and scales | Ordering rules get written twice (TypeScript and SQL), with real differences between the two (see TD-02). The contract test grows, and the risk of the two drifting is high. |
| C. A generic criteria object passed to the repository | Flexible | A query language nobody asked for. Overbuild. |

**When to revisit:** move to B when the task count or latency makes it necessary, for example more than about 10k tasks or p95 above 100 ms. At that point the domain comparators become the test oracle for the SQL versions.

### 3.4 Time (NFR-01, D-03)

- `makeGetOverdueTasks({ tasks, clock })` receives the `Clock` port. The composition root wires in `systemClock`, and tests pass a fixed clock.
- Only the server decides what's overdue. The UI never computes "overdue" from the browser's clock. That avoids duplicating the rule, clock skew between devices, and hydration mismatches.

**TD-08: Enforcing NFR-01**

| Option | Pros | Cons |
|---|---|---|
| A. Code review only | Nothing to set up | The brief says this is a *common default AI mistake*. Reviews miss it. |
| **B. ESLint `no-restricted-syntax` in `domain/` and `application/`**, banning `Date.now()`, `Date()` called without `new`, `new Date()` with no arguments, and `performance.now()` *(recommended)* | Mechanical, fast, and explains itself in the error message. `new Date(value)` stays allowed. | Can't see clock reads hidden inside a dependency. The core's only dependency is Zod in `application/` (ADR-006), used for parsing, so the risk is low. |

### 3.5 Encapsulation (NFR-03)

Two layers of protection:
1. The repository returns copies (already in the contract).
2. Each query use case returns a **new array** of tasks that are already copies.

The view-model mapping (`toTaskView`) builds fresh objects as well. NFR-03 is verified at the **use-case level**: mutate the result, including a `Date`, then re-query and confirm nothing changed. That's where the brief's "query methods" live.

---

## 4. FR-01 Create (built; deltas only)

Behaviour is built and tested (D-01, D-05, D-06, D-07). Changes from this spec, all made in the foundation change:
1. **Strict input.** `createTaskInput` switches from `z.object` to `z.strictObject`, so unknown fields are rejected. Before Wave 0, Zod silently dropped them, so `POST {…, "extra": 1}` returned 201. **This was a behaviour change** (NFR-02), delivered in PR-00b. `parseInput` reports each unknown field under its own name, for example `errors: { "extra": ["Unknown field."] }`, instead of under `"_"`.
2. **API response:** a bare `Task` with `201` instead of `{ data }`. Errors become Problem Details (TD-07). The existing e2e assertions are updated.
3. **No `Location` header.** REST convention suggests one, but there's no `GET /api/tasks/{title}` (not a requirement). Pointing clients at a URL they can't GET is worse than omitting it.
4. **UI:** the create form moves into its own component (`CreateTaskForm`), see §11. The optimistic row is only added in `view=all` (§9.2).

## 5. FR-02 Complete a task

**Core.**
- `makeCompleteTask({ tasks })` takes `(ctx, input)`; `ctx` is per D-09. Input is `{ title: string }`, which must not be blank once trimmed (strict schema).
- It returns `tasks.update(title, completeTask)`.
- Errors: `NotFoundError` for an unknown title (AC2), `ConflictError` if the task is already COMPLETE (D-02). Either way, no state changes (atomicity per TD-03).

**API.** `PATCH /api/tasks/{title}` with the JSON Merge Patch body `{ "status": "COMPLETE" }` (§8). The body is validated by a strict transport schema in `presentation/task/http/complete.ts` (§8.5).

| Case | Status |
|---|---|
| Success | `200` with the updated Task |
| Malformed JSON | `400` |
| A malformed percent-escape in the path | The framework's plain-text `500` (documented limit, §8.1) |
| Any field other than `status` (editing is out of scope) | `400` |
| `status` other than `COMPLETE` (reopening is out of scope) | `400` |
| Unknown title | `404` |
| Already complete | `409` |

**UI.**
- Each PENDING row gets a **Complete** button. It calls `completeTaskAction({ title })` in `presentation/task/actions.ts`.
- The row flips to COMPLETE optimistically. On an `ActionResult` error with code `NOT_FOUND` or `CONFLICT`, it reverts and shows the message.
- COMPLETE rows show no button.

**Depends on:** the foundation change (`lifecycle.ts` location, component split). FR-02 is the only FR that changes the repository port.

## 6. FR-03 List by priority

**Core.**
- `makeListTasksByPriority({ tasks })` takes `(ctx, input)`. Input is `{ priority }`, the exact enum value (D-05).
- It keeps tasks where `status === "PENDING"` and `priority === input.priority`.
- Sort: `compareByDueDateNullsLast`, then `compareByTitleKey` (D-04, TD-02).
- Returns a new array (NFR-03).

**API.** `GET /api/tasks?status=PENDING&priority=HIGH` returns `200 { data: Task[] }`. An invalid priority returns `400`, and the message lists the allowed values (D-05). For the parameter rules, see TD-06.

**UI.** On `/?view=priority&priority=HIGH`, a priority selector renders the server-filtered list (TD-09). The UI filters nothing itself.

**Depends on:** the foundation change (`ordering.ts`, query dispatch, view selector). Test fixtures need COMPLETE tasks, but FR-02 is built in parallel. Fixtures therefore build them directly (`{ ...createTask(…), status: "COMPLETE" }`, then `insert`). The e2e test for COMPLETE exclusion goes in the integration slice (§11).

## 7. FR-04 Get overdue tasks

**Core.**
- `makeGetOverdueTasks({ tasks, clock })` takes `(ctx)`. It reads `now = clock.now()` **once per call**, so every comparison uses the same instant.
- It keeps tasks where `isOverdue(task, now)` is true (PENDING, has a due date, strictly before now; D-03).
- Sort: `compareBySeverity`, then `compareByDueDateNullsLast`, then `compareByTitleKey` (NFR-04, D-10).
- Returns a new array (NFR-03).

**API.** `GET /api/tasks?overdue=true` returns `200 { data: Task[] }`.

**UI.** `/?view=overdue` renders the server-computed list (TD-09, §3.4).

**Depends on:** the foundation change. The e2e step "completing it removes it from the view" needs FR-02. End-to-end coverage as a whole depends on **OQ-02** (§12 R-1).

---

## 8. HTTP API contract (REST, OpenAPI 3.1)

Conventions (D-11, from the brief):
- Resource-oriented URLs.
- Create and update methods always carry a JSON request body.
- Standard status codes.
- The machine-readable contract is [`openapi.yaml`](openapi.yaml).
- Any operation can return `500` with a Problem body (`INTERNAL_ERROR`).

| Method | Path | Body | Success | Errors | Requirement |
|---|---|---|---|---|---|
| `GET` | `/api/tasks` | – | `200 { data: Task[] }` (all tasks, insertion order) | `400` | Entry point |
| `GET` | `/api/tasks?status=PENDING&priority={p}` | – | `200 { data: Task[] }` | `400` | FR-03 |
| `GET` | `/api/tasks?overdue=true` | – | `200 { data: Task[] }` | `400` | FR-04 |
| `POST` | `/api/tasks` | `{ title, priority, dueDate? }` | `201 Task` | `400`, `409` | FR-01 |
| `PATCH` | `/api/tasks/{title}` | `{ "status": "COMPLETE" }` | `200 Task` | `400`, `404`, `409` | FR-02 |

### 8.1 TD-05: Resource identity in the API

Step 2 originally proposed `POST /api/tasks/complete` with `{ title }` in the body. D-11 (REST and OpenAPI conventions; create and update requests carry a JSON body) changes the recommendation:

| Option | Pros | Cons |
|---|---|---|
| A. `POST /api/tasks/complete` with `{ title }` | Works for every title, because the title is in the body | RPC-style, not REST. "complete" becomes a reserved path segment. |
| **B. `PATCH /api/tasks/{title}` with `{ "status": "COMPLETE" }`** *(recommended)* | Standard REST and OpenAPI. The body carries the change. It extends naturally if editing ever comes into scope. | **Not every valid title is addressable by URL** (see the limits below). Clients must percent-encode (`encodeURIComponent`). |
| C. `PUT /api/tasks/{title}/status` with `{ "status": "COMPLETE" }` | Narrow sub-resource, so it can't be mistaken for general editing | Same addressing limits as B. A sub-resource for a single field. PUT implies the client sets any status, which reopening (out of scope) contradicts. |

**Known limits of B, and how each is handled:**

| Case | What happens | Handling |
|---|---|---|
| Title contains `/` | Clients send `%2F`. The bundled Next.js docs show `%2F` kept inside one segment, but only for Go route handlers, not TypeScript ones. | e2e test. Fallback: a catch-all `[...title]` segment joined with `/`. |
| Title is exactly `.` or `..` | Browsers and `fetch` treat these, even encoded as `%2e`, as relative path steps and resolve them away before sending. **Can't be addressed.** | Accepted limitation for now (**OQ-05** in the brief: reject these titles at creation?). The UI isn't affected, because the Server Action takes the title in its body. |
| Very long title | Node rejects requests whose request line and headers exceed about 16 KiB with `431`. Encoding makes non-ASCII titles 3 to 9 times longer. | Depends on **OQ-04**. A title limit of about 1,000 characters removes the risk. The UI isn't affected. |
| Unencoded `/` (client bug) | No route matches, and Next.js returns its HTML 404 rather than a Problem body. | Accepted, and documented in openapi.yaml. |
| Malformed percent-escape (`%E0%A4%A`) | Next.js decodes the path before any route handler runs, fails, and returns its own plain-text `500` (found while building PR-01). Only a `src/proxy.ts` could intercept it. | **Accepted limitation** (product owner, Dec 4, 2026). `encodeURIComponent` never produces a malformed escape, so only a broken client hits it. No proxy is added for this case. An e2e test pins the framework `500`, so a framework change shows up. |

The path segment is resolved through `toTaskKey`, so `/api/tasks/BUY%20MILK` completes "Buy milk" (D-01).

### 8.2 TD-06: How queries are expressed in the API

| Option | Pros | Cons |
|---|---|---|
| A. `?priority=HIGH`, implicitly PENDING only | Short | **Surprising semantics:** a filter that silently also filters by status, while `GET /api/tasks` returns COMPLETE tasks too. |
| B. Sub-resources such as `GET /api/tasks/overdue` | Readable | **Collides with task identity.** The static `overdue` route would capture requests meant for a task titled "overdue". `PATCH` would then reach a route with no `PATCH` handler and get 405. |
| **C. Exact query-parameter combinations, each backed by a use case** *(recommended)* | Honest semantics (`status=PENDING&priority=HIGH` says exactly what it returns). No path collisions. A generic filter engine can come later without breaking anything. | Unsupported combinations must return `400` with a list of the supported ones. That's a little unusual, but explicit. |

**Rules for option C.** Parameter names and values are matched exactly and are case-sensitive. The supported combinations are:
- `{}`: list all tasks.
- `{status=PENDING, priority=HIGH|MEDIUM|LOW}`: FR-03.
- `{overdue=true}`: FR-04.

Everything else returns `400`, including:
- unknown parameters;
- repeated parameters (`priority=HIGH&priority=LOW`);
- empty values (`overdue=`);
- case variants (`status=pending`, `overdue=TRUE`);
- partial combinations (`priority=HIGH` alone, `overdue=true&priority=LOW`).

### 8.3 TD-07: Response and error format (D-08)

| Option | Pros | Cons |
|---|---|---|
| A. Keep today's `{ data }` / `{ error: { code, message, fieldErrors } }` everywhere | Already built | Custom format that standard HTTP clients and tooling don't recognise. |
| B. Bare resources and arrays; RFC 9457 errors | The most conventional REST style | A bare array can't grow pagination metadata without a breaking change. |
| **C. Bare single resources; collections as `{ data: [...] }`; errors as RFC 9457 `application/problem+json`** *(recommended)* | Standard error format with tooling support. Collections have room for a future `nextCursor` without breaking (ARCHITECTURE open question on pagination). Same pattern as widely used public APIs. | Changes the FR-01 response and error shape now. It's internal, so the cost is small. |

Error body:

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Invalid input.",
  "code": "VALIDATION_ERROR",
  "errors": { "priority": ["Priority must be one of HIGH, MEDIUM, LOW."] }
}
```

`code` (stable and machine-readable: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT` or `INTERNAL_ERROR`) and `errors` (per-field messages) are extension members. Server Actions keep returning `ActionResult`, built from the same mapping function in `presentation/shared/errors.ts`.

### 8.4 TD-12: Checking request media types (NFR-02)

| Option | Pros | Cons |
|---|---|---|
| **A. No check: parse every POST and PATCH body as JSON, whatever the `Content-Type`** *(recommended)* | Simple, and consistent across both write methods. Malformed bodies are still rejected with `400`. Nothing in the brief asks for more. `application/merge-patch+json` is accepted naturally. | Lenient. A client sending JSON labelled `text/plain` succeeds. |
| B. `415` unless the type is `application/json` or `application/merge-patch+json`, for both POST and PATCH | Strict HTTP semantics | Edge cases to specify (`; charset=utf-8`, a missing header), a new error code, and a new code path, all without a requirement behind them. Overbuild. |

Input rules either way:
- Request bodies are parsed with strict schemas: unknown fields return `400`.
- Malformed JSON returns `400`, never `500`.

### 8.5 Where transport parsing lives

`presentation/task/http/` holds the HTTP-only schemas, so two implementers can't put them in different places:
- the PATCH body (`{ status: "COMPLETE" }`);
- the TD-06 query combinations;
- decoding of the path segment.

They use `parseInput` from `application/shared/parse-input.ts`, which raises `ValidationError`. The shared mapper then turns that into a Problem body. Route files in `app/api/` stay one-liners that delegate to these modules.

The layer rules allow this. Presentation may import values from `application/` and `domain/`; only `infrastructure/` is off-limits. The ARCHITECTURE.md table previously said "types only", which the code had never followed. That's now corrected.

## 9. UI entry point

### 9.1 TD-09: How the UI selects a view

| Option | Pros | Cons |
|---|---|---|
| **A. URL search params on `/` (`view=all\|priority\|overdue`, `priority=…`), with the server calling the matching use case** *(recommended)* | Shareable and bookmarkable, back button works, no rules duplicated on the client, and it mirrors the API. | Each view switch is a server round-trip. With `cacheComponents`, `searchParams` is request data, so `app/page.tsx` must read it inside the existing `<Suspense>` boundary. |
| B. Client-side filtering of the full list | Instant switching | **Duplicates FR-03 and FR-04 rules in the browser** (violates ADR-002), and the browser clock would decide what's overdue. |
| C. Separate routes (`/priority/[p]`, `/overdue`) | Clean URLs | More layout and route files for three near-identical views. |

**Invalid URLs** (the UI is forgiving where the API is strict):
- An unknown or missing `view` shows `view=all`.
- `view=priority` with a missing or invalid `priority` shows the selector with no list, plus the D-05 message if a value was given.

### 9.2 Interaction

- **Create:** the optimistic row is added **only in `view=all`**. In a filtered view, the server's refresh places the new task correctly, or leaves it out.
- **Complete:** optimistic, see §5.
- **Feedback:** after any mutation, `refresh()` re-renders the current view. A task completed while in the Overdue view therefore drops out of it.
- **Accessibility:** controls are labelled; field errors are linked with `aria-describedby`; the view selector is a navigation landmark with `aria-current`.

### 9.3 TD-11: Displaying local dates without mismatch or flash (existing defect; Entry points)

Before Wave 0, `TasksPanel` called `toLocaleString()` while rendering (fixed in PR-00c with option B). When the server and browser differ in timezone or locale, the server's HTML and the browser's first render differ, and React reports a hydration mismatch. Local runs don't show it, because Playwright and the server share one machine.

| Option | Pros | Cons |
|---|---|---|
| A. `useEffect`: render a stable UTC string first, switch to local time after mount | Simple, and no mismatch | **Visible flash** from UTC to local time. The bundled guide (`guides/preventing-flash-before-hydration.md`) names this as the drawback. |
| **B. Inline-script pattern from that guide**: `<time dateTime>` with `suppressHydrationWarning`, plus a small inline script that rewrites the text before first paint *(recommended)* | No flash and no mismatch. It's the approach Next.js documents. Encapsulated in one `<LocalTime>` component. | Needs a little inline script. If a Content Security Policy is added later, the script needs a nonce. |
| C. Always show UTC | Simple and deterministic | Unfriendly for users. |
| D. Detect the timezone on the server (cookie or header) | No client work | Infrastructure for a demo. Overbuild. |

**Test:** the e2e test sets Playwright's `timezoneId` and `locale` (via `test.use`) to values that differ from the server's, for example `Pacific/Auckland` and `ja-JP`. It then asserts that the console shows no hydration errors and that the local time is displayed.

## 10. Test strategy and matrix

### 10.1 Conventions

- **Tags:** every test carries the requirement IDs it verifies, as Playwright `tag: ['@FR-02']` or in the Vitest `describe` title (`FR-02 …`). The drift check greps for these tags.
- **Regression vs non-regression (E2E only):** E2E tests for shipped behaviour are tagged `@regression`. A PR's new E2E tests are tagged `@new` and become `@regression` once merged. Vitest tests carry requirement IDs only.
- **Fixed dates in e2e:** `2000-01-01T00:00:00Z` is always overdue and `2100-01-01T00:00:00Z` never is. No test-only clock exists in production code. Exact time boundaries are unit-tested with a fixed clock. This depends on OQ-02 (§12 R-1).
- **Shared store in e2e:** each test creates uniquely titled tasks and asserts on **their relative order** within a view, never on the whole list.

### 10.2 TD-10: Data for use-case tests

Use-case tests need a repository. The layer rule forbids `application/` from importing `infrastructure/`, and ADR-002 says that rule is never loosened without a new ADR.

| Option | Pros | Cons |
|---|---|---|
| A. A hand-written fake repository in `application/` tests | Keeps the layering pure | Duplicates the in-memory adapter, and the fake can drift from the contract. |
| B. Lint exception: `src/application/**/*.test.ts` may import the in-memory adapter | Tests sit next to the use cases | Loosens a boundary, so needs an ADR amending ADR-002. |
| **C. Wired-use-case tests in `src/composition/*.test.ts`**, built from an exported `buildContainer({ tasks, clock })` with the real in-memory adapter and a fixed clock *(recommended)* | **No rule changes.** The adapter is already verified by the contract suite. Tests exercise the real wiring, so a mis-wired clock is caught too. | Tests live away from the use-case files. Needs one file per FR to avoid collisions (§11). |

Built in PR-00a. From the tag foundation (PR-00d, §14.7) on, `buildContainer` also takes `tags` (the `TagRepository`) and `ids` (an `IdGenerator`): `buildContainer({ tasks, clock, tags, ids })`. Wired tests pass all four, using in-memory adapters, a fixed clock and a fixed id sequence.

### 10.3 Matrix

| Requirement and criterion | Level | Test |
|---|---|---|
| FR-01 all criteria | – | Exist (contract, domain, input, e2e). Updated for TD-07. |
| FR-01 / NFR-02 unknown field rejected | input + e2e API | `400`, error keyed by the field name |
| FR-02 status becomes COMPLETE | domain + wired use case | `completeTask` returns a COMPLETE task; the use case persists it |
| FR-02 unknown title: rejected, no change | wired use case + e2e API | `NotFoundError`, then 404; list unchanged |
| FR-02 / D-02 already COMPLETE: rejected, no change | domain + wired use case + e2e API | `ConflictError`, then 409 |
| FR-02 / D-01 case-insensitive lookup | wired use case | completing "BUY MILK" completes "Buy milk" |
| FR-02 / TD-03 atomic update; identity change rejected | contract | if `change` throws, nothing is written; a key change throws a plain `Error` |
| FR-02 / TD-05 title with `/`, `%` or spaces; malformed escape | e2e API | PATCH with an encoded title succeeds; a malformed escape is pinned as the framework's plain-text `500` (documented limit, §8.1) |
| FR-02 / NFR-02 extra field, or `status` other than COMPLETE | e2e API | `400` |
| FR-02 / D-11 PATCH with no body | e2e API | `400` problem+json; the task is unchanged |
| FR-02 UI | e2e | Complete button flips the row; no button on COMPLETE rows |
| FR-03 only PENDING; only that priority | wired use case | a fixture with mixed statuses and priorities |
| FR-03 / D-04 ordering, including the pinned TD-02 tie-break | wired use case | due date ascending, nulls last, title tie-break |
| FR-03 / D-05 invalid priority, message lists the values | input + e2e API | `400`; `errors.priority` names HIGH, MEDIUM and LOW |
| FR-03 / TD-06 unsupported, repeated, empty or case-variant parameters | e2e API | `400` listing the supported combinations |
| FR-03 / NFR-03 copy | wired use case | mutating the result and its `Date` changes nothing |
| FR-03 API and UI happy path | e2e | unique tasks with mixed due dates (including none), one COMPLETE task and one of another priority; API and UI show only the matching PENDING tasks, in D-04 relative order |
| FR-04 / D-03 due exactly now is not overdue; 1 ms before is | domain | `isOverdue` boundary cases |
| FR-04 / NFR-04 severity order | wired use case | all three priorities; **MEDIUM before LOW**, which alphabetical order would get wrong |
| FR-04 then due date, then D-10 tie-break | wired use case | same priority with different dates; same priority and date |
| FR-04 excludes no-due-date and COMPLETE tasks | wired use case | fixture |
| FR-04 / NFR-01 fixed time | wired use case + lint | fixed `Clock`; the TD-08 rule fails on a planted `Date.now()` |
| FR-04 / NFR-03 copy | wired use case | same as FR-03 |
| FR-04 API and UI | e2e | a task due in 2000 appears in the overdue view; one due in 2100 doesn't; completing it removes it (needs FR-02) |
| Entry points / TD-09 unknown or missing `view` falls back to all tasks | e2e | `/?view=nope` shows the full list |
| FR-03 / D-05 / TD-09 `view=priority` with an invalid `priority` | e2e | selector shown, no list, D-05 message |
| NFR-02 / TD-07 malformed JSON | e2e API | `400` problem+json, not `500` |
| Entry points / TD-11 no hydration mismatch (defect fix) | e2e | pinned timezone and locale; no hydration errors in the console |
| FR-05 / D-12 name trimmed; blank rejected | domain | `createTag` trims; blank or whitespace-only name is a `ValidationError` on `name` |
| FR-05 / NFR-02 input shape | input | missing `name`, unknown field: `400`, keyed by field |
| FR-05 / D-12 stored with a generated id; duplicate name ignoring case rejected, original unchanged | wired use case + contract + e2e API | fixed `IdGenerator` gives the id; `"Urgent"` then `"  URGENT "` is a `ConflictError`, then 409; the first tag is unchanged |
| FR-05 / D-13 long names | wired use case | a 5,000-character name is stored |
| FR-06 creation order; copy | wired use case + contract + e2e API | `200 { data }` in creation order; mutating the result changes nothing (NFR-03) |
| FR-07 tag a task | wired use case + e2e API | link stored; `201` returns the task |
| FR-07 / D-01 case-insensitive title | wired use case | tagging "BUY MILK" tags "Buy milk" |
| FR-07 / D-14 COMPLETE tasks can be tagged | wired use case | fixture COMPLETE task (built directly) is tagged |
| FR-07 unknown tag or task: rejected, no change | wired use case + contract + e2e API | `NotFoundError`, then 404; no link stored |
| FR-07 / OQ-06 already tagged: rejected, no change | wired use case + contract + e2e API | `ConflictError`, then 409 |
| FR-07 / TD-15 any title works (title in the body) | e2e API | titles containing `/`, `%` and spaces, and the titles `.` and `..`, can be tagged |
| FR-07 / NFR-02 body shape | e2e API | missing `title`, extra field, malformed JSON: `400` |
| FR-08 / D-16 only tagged tasks; PENDING before COMPLETE | domain + wired use case | `compareByStatusPendingFirst`; fixture with untagged, PENDING and COMPLETE tasks |
| FR-08 / OQ-07 order within a status group | wired use case | due date ascending, no due date last, then title (D-04 comparators) |
| FR-08 / OQ-08 unknown tag | wired use case + e2e API | `NotFoundError`, then 404 |
| FR-08 / NFR-03 copy | wired use case | mutating the result and its `Date` changes nothing |
| FR-08 API happy path; TD-06 rule on query parameters | e2e API | relative order of unique tasks; any query parameter on the tag GETs returns `400` |
| FR-08 / D-15 completing a tagged task keeps the link | e2e API (needs FR-02) | after `PATCH`, the task is still listed, now in the COMPLETE group |
| TD-14 no random ids in the core | lint | calls to `crypto.randomUUID()`, `crypto.getRandomValues()` and `Math.random()`, and imports of `crypto`, `node:crypto`, `uuid` and `nanoid`, fail lint in `domain/` and `application/`; the application layer-boundary checks still fire |
| FR-07 / TD-15 path and body combined safely | e2e API | a tagging body that carries `tagId` returns `400` with `errors.tagId`; the path's tag is the one used |
| FR-07 blank title | input + e2e API | a blank or whitespace-only `title` returns `400`, not `404` |
| FR-05 / NFR-02 malformed JSON | e2e API | `POST /api/tags` with malformed JSON returns `400` problem+json |
| D-14 no tagging at creation | e2e API | `POST /api/tasks` with a `tags` field returns `400` (unknown field) |
| TD-10 / §14.7 process-wide store upgrade | wired (composition) | a store seeded with only `tasks` gains a working `tags` and keeps its tasks (`process-wide-store.test.ts`) |
| FR-05 to FR-08 UI / TD-17 | e2e | create a tag (duplicate shows the D-12 message); tag a task from its row; `view=tag` lists it; an unknown `tag` shows the picker, no list and a message |

## 11. Change surface, foundation change and dependencies (input to step 4)

**Foundation change: everything shared, done once, before the FRs fan out.** Delivered in Wave 0 (PR-00a, PR-00b, PR-00c).
- **Domain:** add `ordering.ts` next to `task.ts` (all comparators, `PRIORITY_RANK`, `isOverdue`). FR-02 creates `lifecycle.ts` itself, since nothing else touches it. Fix the "sort by index" comment (TD-01).
- **API format:** TD-07 response and Problem format; `z.strictObject` and per-field unknown-key errors (§4); the `presentation/task/http/` module with query dispatch (TD-06) that returns 400 for every combination until an FR registers its branch.
- **UI:** split `TasksPanel` into `CreateTaskForm`, `TaskList`/`TaskRow`, `ViewSelector` and `<LocalTime>` (TD-11). `app/page.tsx` reads `searchParams` (TD-09).
- **Lint:** the TD-08 rule. Export `buildContainer({ tasks, clock })` from the composition root for the TD-10 tests.
- **Tests:** split `e2e/tasks.spec.ts` into one file per FR.

For ownership, [`DELIVERY-ROADMAP.md` §5](../roadmap/DELIVERY-ROADMAP.md) is authoritative and more complete. This table shows the conflict reasoning.

| File | Touched by | Conflict risk after the foundation change |
|---|---|---|
| `domain/task/lifecycle.ts` | FR-02 | None |
| `domain/task/ordering.ts` | Foundation only | None |
| `application/task/task-repository.ts`, contract test, in-memory adapter | FR-02 | None |
| `application/task/{complete-task,list-tasks-by-priority,get-overdue-tasks}.ts` | One FR each | None |
| `composition/container.ts` | Each FR adds one entry plus its imports | Low (trivial merge) |
| `composition/fr-0N-*.test.ts` | One FR each | None |
| `presentation/task/http/query.ts` | FR-03 and FR-04 each register one branch | Low |
| `app/api/tasks/[title]/route.ts` (new) | FR-02 | None |
| `presentation/task/actions.ts` | FR-02 | None |
| `presentation/task/queries.ts` | FR-03 and FR-04 each add one function | Low |
| `presentation/task/components/*` | FR-02 (`TaskRow`), FR-03 and FR-04 (views) | Low |
| `e2e/fr-0N-*.spec.ts` | One FR each | None |

**Dependencies between FRs:**
- FR-02, FR-03 and FR-04 can run in parallel after the foundation change.
- The FR-04 e2e step "completing it removes it" and the FR-03 e2e COMPLETE-exclusion check need FR-02 merged first. They go in an integration slice after all three, so the parallel PRs don't depend on each other.
- Shared docs (`ARCHITECTURE.md`, `openapi.yaml`) are updated in a doc-sync step between waves, not by parallel slices. Concrete slicing: [`DELIVERY-ROADMAP.md`](../roadmap/DELIVERY-ROADMAP.md).
- Tags (FR-05 to FR-08) have their own small foundation and run alongside FR-02 to FR-04: see §14.7.

## 12. Risks and open items

| # | Risk or item | Impact | Mitigation |
|---|---|---|---|
| R-1 | **OQ-02 rejects past due dates at creation** | Overdue tasks can't be created through any entry point, so FR-04 can't be tested end to end without a test clock, which is ruled out. FR-01 would also need the Clock, because the rule needs "now". | FR-04 shipped (PR-03) with past dates allowed, and its e2e tests rely on them. A "reject" decision now means reworking shipped code: FR-01 and the FR-04 e2e tests. If it's "reject", choose between (a) a seeding path in the server that only exists in test builds, which is production code purely for tests, or (b) covering FR-04 with wired-use-case tests and a fixed clock only, with no e2e. |
| R-2 | Titles that can't be addressed by URL (TD-05) | Some tasks can only be completed from the UI | OQ-04 (length) and OQ-05 (`.` and `..`); e2e tests pin the behaviour |
| R-3 | `%2F` in a TypeScript route segment | Titles containing `/` can't be completed through the API | e2e test; catch-all segment as a fallback |
| R-4 | OQ-01 changes `toTaskKey` | Identity and the D-04/D-10 tie-break order both change | The pinned ordering test makes the change visible. Before a database exists, a key migration is needed (note for the cut-over playbook). |
| R-5 | OQ-03 (overdue tie-break) | Comparator change | One comparator in FR-04's sort |
| R-6 | Full-scan queries (TD-04) | Latency at scale | Revisit trigger in §3.3 |
| R-7 | OQ-01 changes `toTaskKey` after links exist | Links store titles, not keys, so they keep matching. Two links that become the same key under the new rule collide, the same case as R-4. | Same handling as R-4. The link contract test links case variants of one title, so a rule change shows up there. |
| R-8 | `tagTask` checks the task, then writes the link (§14.4) | Safe only because tasks can't be deleted or renamed | Revisit if deleting or renaming tasks enters scope: move the check into one atomic repository call. |
| R-9 | Tagging is a `POST` (TD-15) | A client retrying after a lost response gets `409` | Clients treat 409 on tagging as "already done". OQ-06 "accept" would remove it. |
| R-10 | No limit on tag name length (D-13) | (a) Page size grows with the number of tags times name length. (b) Server Actions reject bodies over 1 MB by default (`serverActions.bodySizeLimit`), with a framework error rather than a D-08 message, while route handlers have no such limit. So a name over about 1 MB works through the API but not the UI. | (a) The row control opens on demand (§14.6), so names render once, not once per row. (b) Accepted as a documented limit while D-13 stands; not configured away. Revisit with D-13. |

## 13. Out of scope for this spec

The brief excludes editing, renaming, deleting, reopening, authentication and persistence technology. This spec additionally excludes these, as its own decisions within "thin entry points":
- pagination;
- a `GET` for a single task;
- generic filtering beyond the TD-06 combinations;
- media-type enforcement (TD-12).

For tags, the brief's exclusions (D-17) apply. This spec additionally excludes:
- a `GET` for a single tag;
- showing a task's tags in task lists or the task API (OQ-09 default);
- optimistic UI for tag operations.

---

## 14. Tags (FR-05 to FR-08)

Tags are a separate entity with their own id and name. Links between tags and tasks live outside both (D-12), so the Task keeps its four attributes and ADR-011 is untouched. Operations are limited to create, list, tag a task and list a tag's tasks (D-17). Links are permanent (D-15).

### 14.1 Domain (D-12, D-16)

| Addition | File | Purpose |
|---|---|---|
| `Tag { id, name }`, `createTag({ id, name })` | `domain/tag/tag.ts` (new) | Trims the name and rejects a blank one (`ValidationError` on `name`). Rejects a blank id, which would be a wiring bug. |
| `toTagKey(name)` | `domain/tag/tag.ts` | Name identity for uniqueness: trim, then lowercase (D-12). Same rule as `toTaskKey` today, but a separate function: OQ-01 decides titles only. |
| `STATUS_RANK`, `compareByStatusPendingFirst` | `domain/task/ordering.ts` | PENDING before COMPLETE (D-16). Explicit rank, the TD-01 pattern. |

`createTag` throws a plain `Error` for a blank id, not a `ValidationError`. A blank id is a wiring bug (mapped to `500`), not client input, so it must not surface as `errors.id`, a field the client never sent. This is the same pattern as the identity-change error in §3.2.

A link is not a domain entity: it has no rules beyond its identity. It stores the tag id and the task's **title as stored**, and is identified by `(tagId, toTaskKey(title))`. Like tasks (ADR-011), no derived key is stored. Titles never change (renaming is out of scope), so the stored title stays valid.

### 14.2 TD-13: Where task–tag links are stored

| Option | Pros | Cons |
|---|---|---|
| A. A `tags` list on Task | One read per task | A fifth task attribute: contradicts the Task model, D-12 and ADR-011, and changes every task response |
| B. A list of task keys on Tag | One record per tag | Tags grow without bound. Two concurrent taggings rewrite the same record, which loses an update under a database. Contradicts D-12 ("the link lives outside both"). |
| **C. Link records `(tagId, task title)`, stored apart from tags and tasks, behind the `TagRepository` port** *(recommended)* | Task and Tag are unchanged. Maps to a join table with a composite unique key. Links only come into being through a tag (D-17), so one port, one adapter and one contract test cover them. | One port covers two kinds of record. Split it if links ever get a lifecycle of their own (for example untagging). |
| D. A separate `TaggingRepository` port | Single-purpose ports | One more port, adapter, contract and wiring for two methods. The "tag exists" check would span two ports. That's as safe as the task check C already accepts (R-8), because tags can't be deleted either (D-17), but it's more moving parts for no gain. |

Port (new, `application/tag/tag-repository.ts`):

```ts
interface TagRepository {
  insert(tag: Tag): Promise<void>;                     // ConflictError on duplicate toTagKey(name); atomic. A duplicate id is a plain Error (programming error).
  list(): Promise<Tag[]>;                              // creation order, copies
  findById(id: string): Promise<Tag | null>;           // a copy, or null
  link(tagId: string, title: string): Promise<void>;   // NotFoundError if no such tag; ConflictError if (tagId, toTaskKey(title)) is already linked; atomic
  listLinkedTitles(tagId: string): Promise<string[]>;  // NotFoundError if no such tag; titles as stored, in link order; a new array
}
```

Contract cases:
- `insert` rejects a name that matches an existing one ignoring case and whitespace, and the stored tag is unchanged.
- `insert` with an id that already exists throws a plain `Error` and changes nothing. A test id sequence that repeats can't silently overwrite a tag.
- `list` keeps creation order and returns copies.
- `findById` returns a copy, or `null` for an unknown id.
- `link` on an unknown tag raises `NotFoundError` and stores nothing.
- Linking `"Buy milk"` and then `"  BUY MILK "` to the same tag raises `ConflictError`: identity goes through `toTaskKey`.
- `listLinkedTitles` raises `NotFoundError` for an unknown tag. It returns titles as stored, in link order, as a new array; changing it changes nothing.

The adapter stores the title it's given and compares through `toTaskKey`, as `InMemoryTaskRepository` does. It doesn't check that the task exists; the use case does (§14.4).

### 14.3 TD-14: How tag ids are generated (NFR-01 by analogy)

| Option | Pros | Cons |
|---|---|---|
| A. `crypto.randomUUID()` in the use case | No new code | Non-deterministic. Tests can still read the id that comes back, but can't state the expected id up front, so fixtures and assertions get clumsier. |
| **B. An `IdGenerator` port (`next(): string`) in `application/shared/ports.ts`. `infrastructure/system/random-id-generator.ts` uses `crypto.randomUUID()`. Tests pass a fixed sequence. Lint closes the obvious bypasses in the core (below).** *(recommended)* | Deterministic, readable tests. Mirrors the `Clock` and TD-08. Cheap. | One more port. Lint can't see randomness hidden inside an allowed dependency. |

**The TD-14 lint rules**, for `domain/**` and `application/**`:
- `no-restricted-syntax` bans calls to `crypto.randomUUID()`, `crypto.getRandomValues()` and `Math.random()`. These selectors are added to the existing TD-08 block.
- `no-restricted-imports` bans `crypto`, `node:crypto`, `uuid` and `nanoid`. The domain already bans every package. For `application/`, these patterns must be **added to the existing boundary rule's patterns**. A second `no-restricted-imports` entry for the same files would replace the boundary rule (flat config doesn't merge rule options), silently dropping the layer checks.
| C. Derive the id from the name (a slug) | No generator | That's the name as identity, which the product owner rejected (D-12). Two names that differ only in case would collide. Breaks if renaming is ever added. |

Ids are opaque strings (UUIDs from the system generator). Clients must not parse them. UUIDs are URL-safe, so tag ids in paths have none of TD-05's limits.

### 14.4 Use cases (one per file, ADR-013; TD-04 applies)

All live in `application/tag/`, take `(ctx, input)` (D-09) and parse `unknown` input with a strict schema (unknown fields rejected).

| Use case | Deps | Input | Behaviour | Errors |
|---|---|---|---|---|
| `makeCreateTag` | `tags`, `ids` | `{ name }` | `createTag({ id: ids.next(), name })`, then `tags.insert`. Returns the tag. | `ValidationError` (missing or blank name, unknown field); `ConflictError` (D-12) |
| `makeListTags` | `tags` | – | `tags.list()`, as a new array | – |
| `makeTagTask` | `tags`, `tasks` | `{ tagId, title }`. Both must be non-blank once trimmed; a blank one is a `ValidationError` (`400`), as for FR-02's title (§5). | 1. `tags.findById` (else `NotFoundError`). 2. Find the task in `tasks.list()` by `toTaskKey` (else `NotFoundError`). 3. `tags.link(tagId, task.title)`. Returns the task. | `ValidationError`; `NotFoundError` (tag or task); `ConflictError` (OQ-06) |
| `makeListTasksByTag` | `tags`, `tasks` | `{ tagId }` | `tags.listLinkedTitles(tagId)`, mapped through `toTaskKey` into a set, then keep the tasks from `tasks.list()` whose `toTaskKey(title)` is in that set. Sort: `compareByStatusPendingFirst`, then `compareByDueDateNullsLast`, then `compareByTitleKey` (D-16, OQ-07). Returns a new array (NFR-03). | `ValidationError`; `NotFoundError` (OQ-08) |

`makeTagTask` checks the task, then writes the link, across two ports. That's safe because tasks can never be deleted or renamed (BRIEF out of scope): a task that exists at the check still exists at the write (R-8). The duplicate-link check is atomic inside `link`.

### 14.5 HTTP API (TD-15, TD-16)

| Method | Path | Body | Success | Errors | Requirement |
|---|---|---|---|---|---|
| `GET` | `/api/tags` | – | `200 { data: Tag[] }` (creation order) | `400` | FR-06 |
| `POST` | `/api/tags` | `{ name }` | `201 Tag` | `400`, `409` | FR-05 |
| `POST` | `/api/tags/{tagId}/tasks` | `{ title }` | `201 Task` (the tagged task) | `400`, `404`, `409` | FR-07 |
| `GET` | `/api/tags/{tagId}/tasks` | – | `200 { data: Task[] }` (D-16 order) | `400`, `404` | FR-08 |

- The tag resource is `{ id, name }`. TD-07 and TD-12 apply unchanged: bare resources, `{ data }` collections, Problem Details, bodies parsed as JSON whatever the `Content-Type`, strict bodies.
- Both `GET`s take no query parameters. Following the TD-06 rule, any parameter returns `400`.
- **Tagging combines a path value and a body.** `presentation/tag/http/` parses the body with a strict transport schema `{ title }` first, through `parseInput` (§8.5 pattern, like FR-02's PATCH body). Only then does it call `tagTask(ctx, { tagId, title })` with `tagId` taken from the path. A body that carries `tagId`, or any other extra field, returns `400` with `errors.tagId: ["Unknown field."]` (or that field's name). A non-object body returns `400`. The body is never spread into the use-case input, so it can't override the path.
- `{tagId}` is an opaque value, used as Next.js hands it over, with no extra decoding. Any non-blank id that doesn't match a tag returns `404`, never `400`: since ids are opaque, the server can't tell a malformed id from an unknown one. A blank id (for example `%20`) fails the use case's input check and returns `400` with `errors.tagId`.
- HTTP-only parsing lives in `presentation/tag/http/`, and route files in `app/api/tags/` only delegate (§8.5 pattern). The response helpers (`json`, `collection`, `withProblemDetails`, `readJsonBody`) are **imported from `@/presentation/task/http/responses`**, not copied or moved. Nobody owns that file in Wave 1; moving it to a shared folder is a later refactor.

**TD-15: How a task is tagged over HTTP**

| Option | Pros | Cons |
|---|---|---|
| **A. `POST /api/tags/{tagId}/tasks` with `{ "title": … }`** *(recommended)* | The title is in the body, so **every** title works, including `.`, `..`, `/` and very long ones (none of TD-05's limits). Tag ids are URL-safe. Adds a member to the tag's task collection, the same resource as TD-16. A new route folder, apart from FR-02's `[title]` route. | `POST` isn't idempotent: a retry after a lost response gets `409` (R-9). |
| B. `PUT /api/tasks/{title}/tags/{tagId}` | Idempotent | The title is in the path, so TD-05's limits apply. It nests inside FR-02's `[title]` route folder. It reads like editing a task, which is out of scope. |
| C. `POST /api/taggings` with `{ tagId, title }` | Simple | A top-level resource with no `GET`; RPC in REST clothing |

**TD-16: How tasks are listed by tag over HTTP**

| Option | Pros | Cons |
|---|---|---|
| **A. `GET /api/tags/{tagId}/tasks`** *(recommended)* | The same resource as tagging. `404` for an unknown tag is natural on a path resource (OQ-08). Adds nothing to the shared `http/query.ts` dispatch table that FR-03 and FR-04 append to in the same wave. | A second place that lists tasks, beside `GET /api/tasks` |
| B. `GET /api/tasks?tag={tagId}` as a TD-06 combination | Every task query in one place | `404` for a filter value is unusual (most APIs return an empty list). One more append to a shared file in Wave 1. |

### 14.6 UI (TD-17)

| Option | Pros | Cons |
|---|---|---|
| **A. Everything on `/`.** A "Tags" section with a create form and the tag list; a `tag` view in the TD-09 registry (`/?view=tag&tag={id}`); a tag control on each task row. *(recommended)* | One page, like every other operation. The view mirrors the API (TD-09). No new routes or layouts. | The page grows a second section. |
| B. A separate `/tags` page | Clear separation | Another route and layout for two small forms; tagging still needs the row control on `/` |
| C. Tags through the API only | Nothing to build | The brief requires both entry points |

Details for option A:
- **Create:** a form with an input labelled "Tag name" and a button "Create tag". Field errors are linked with `aria-describedby` (§9.2). No optimistic row (§13).
- **List:** each tag links to `/?view=tag&tag={id}`.
- **Tag view** (`components/views/by-tag-view.tsx`, registered with `optimisticCreate: false`): the view component itself renders a tag picker; the shared view selector only gains a link to `?view=tag`. With no `tag` given, it shows the picker and nothing else, with no message. With an unknown `tag`, it shows the picker, no list and a message. This is the forgiving rule of §9.1.
- **Row control, opened on demand.** Each row has a button "Tag task". Clicking it reveals, for that row only, a select labelled "Tag" and a button "Apply tag". A conflict or not-found result shows its message on that row.
  - The control is hidden on pending (optimistic) rows, and when no tags exist.
  - Opening on demand means tag names are rendered once, not once per row (R-10). The closed control also adds no text that existing tests match rows on (`filter({ hasText: title })`).
- **Accessible names are pinned** in one place: the PR-00c "Contract to preserve" in the roadmap. The tag names are "Tag name", "Create tag", "Tag task", "Tag" and "Apply tag". None contains "Title", "Priority" or "Add task", which existing tests locate without `exact`; new tests use `exact: true`.
- **Wiring:** Server Actions `createTagAction` and `tagTaskAction` live in `presentation/tag/actions.ts`, and reads in `presentation/tag/queries.ts`. After a write, `refresh()` re-renders the current view, so a newly tagged task appears in an open tag view.
- **Rows don't show their tags** (OQ-09 default).

### 14.7 Delivery shape (input to the roadmap)

- **Tag foundation, before Wave 1** (PR-00d): `domain/tag/tag.ts`, `STATUS_RANK` and its comparator, the `IdGenerator` port, its system adapter and lint rules (TD-14), the `TagRepository` port, in-memory adapter and contract (TD-13), and `buildContainer({ tasks, clock, tags, ids })`.
  - The process-wide store (`globalThis.__taskManagerRepos`) must add a missing `tags` member to an existing object, rather than only creating the object when absent. Otherwise a `pnpm dev` session started before PR-00d keeps a store without `tags` after a hot reload.
  - **Why it can't run inside Wave 1:** the container's deps type is a hotspot. Changing it while FR-02 to FR-04 write wired tests against `buildContainer({ tasks, clock })` would break their tests at merge.
- **Tag core and API, in Wave 1** alongside FR-02 to FR-04: the four use cases, wired tests, the `/api/tags` routes and API e2e. Its only shared-file change is appended entries in `container.ts`.
- **Tags UI, in Wave 2:** it needs `task-row.tsx`, which FR-02 owns in Wave 1, and appends to `views.ts`.
- **Cross-feature:** "completing a tagged task keeps it, in the COMPLETE group" needs FR-02, so it goes in the integration slice.

## Changelog

- **v0.3.4 (Dec 4, 2026):** Wave 2 doc-sync. Everything in the spec is built. TD-17 is built on its default (ADR-030), and the store-upgrade test exists. §14.6 points to the roadmap's PR-00c contract as the single list of pinned names (drift r5 #6).
- **v0.3.3 (Dec 4, 2026):** From drift-check r4: a blank `tagId` is a `400` (§14.5), and R-1 is restated for shipped FR-04.
- **v0.3.2 (Dec 4, 2026):** Wave 1 doc-sync. §1 traceability shows FR-02 to FR-04 built, and FR-05 to FR-08 built through the core and API. §2 marks TD-03 to TD-05 and TD-13 to TD-16 as built on defaults (ADR-023 to ADR-029).
- **v0.3.1 (Dec 4, 2026):** A malformed percent-escape in `/api/tasks/{title}` is a documented limit, not a `400`. Next.js fails before the route handler runs and returns a plain-text `500` (§5, §8.1, §10.3). Found by PR-01; decided by the product owner.
- **v0.3 (Dec 4, 2026):** Tags, from BRIEF v0.4:
  - new §14 (FR-05 to FR-08, D-12 to D-17) with TD-13 to TD-17;
  - §10.3 matrix rows, §11 note, risks R-7 to R-10, §13 exclusions;
  - fixes from the spec review of the tags section: a strict `{ title }` transport schema for tagging; links store titles (ADR-011); a complete link contract; full TD-14 lint rules; pinned accessible names and an on-demand row control; R-10.

  Also: OQ-05 is cited as a brief question, `@new` and `@regression` are E2E-only, and the pre-Wave-0 "today" text is in the past tense (drift r3).

  Wave 0 status:
  - TD-01, TD-02 and TD-06 to TD-12 are marked signed off (ADR-014 to ADR-022);
  - §1 traceability reflects the merged Wave 0;
  - §10.2 notes the extended `buildContainer` deps.
- **v0.2.2 (Dec 4, 2026):** Traced D-11 (brief v0.3): cited in §8 and TD-05, new §10.3 row for a PATCH with no body. The header cites ADR-013 (one use case per file).
- **v0.2.1 (Dec 4, 2026):** Adjustments from roadmap slicing for parallel safety:
  - §6 fixtures build COMPLETE tasks directly;
  - `lifecycle.ts` is created by FR-02;
  - cross-FR e2e tests move to an integration slice;
  - shared docs go through doc-sync.

  TD and OQ sign-off is deferred to build day.
- **v0.2 (Dec 4, 2026):** Took in the independent review of v0.1 (22 findings, none blocking; see the review record).
  - Added TD-12 (media types) and option B (inline script) to TD-11.
  - TD-10 now recommends wired-use-case tests in `composition/`, so no lint exception.
  - Corrected the claims in TD-02, TD-05 and TD-08.
  - Added the foundation change, FR dependencies, risk R-1 (OQ-02 vs e2e), the TD-05 addressing limits, the FR-03 e2e happy path and the missing matrix rows.
  - FR-01 now rejects unknown fields.
- **v0.1 (Dec 4, 2026):** First draft.
