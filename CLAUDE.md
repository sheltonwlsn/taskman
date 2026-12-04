# Task Manager

Create, complete and query tasks. Next.js 16.5 (App Router, `cacheComponents` on), TypeScript, Tailwind, pnpm, in-memory storage. Internal demo; single user; no auth.

@AGENTS.md

**State:** FR-01 (create) and the Wave 0 foundation (PR-00a/b/c) are built. FR-02 to FR-04 and tags (FR-05 to FR-08) are specified but **not built**. Build in roadmap order: Wave 0b (PR-00d, tag foundation) merges before any Wave 1 slice. If a request maps to a slice whose "Depends on" slices aren't merged, say so and stop.

## Where the truth lives

| Question | Source |
|---|---|
| What must it do? Is X in scope? | `docs/product/BRIEF.md`: FR-##, NFR-##, decisions D-##, open questions OQ-## |
| How is it built? Which option? | `docs/specs/TECH-SPEC.md`: TD-##, test matrix (§10), change surface (§11) |
| HTTP contract | `docs/specs/openapi.yaml` |
| As-built architecture, ADRs, playbooks | `docs/ARCHITECTURE.md` |
| Which slice, what order, which files you own | `docs/roadmap/DELIVERY-ROADMAP.md` (slice cards, §5 ownership matrix, §7 ports) |

**Not a source:** `bootstrap/` holds the transcript of the scaffolding session. It's a historical record, superseded by the docs above. Never read it, and exclude it from repo-wide searches (`grep -r --exclude-dir=bootstrap`, `rg -g '!bootstrap'`). Reads are denied in `.claude/settings.json`.

The spec and roadmap describe the **target**. Code that lags behind a slice that hasn't merged yet is expected, not a conflict. **Stop and report** only when two docs disagree on what to build. Say which side the precedence favours (brief on scope, spec on design, roadmap on files and order), but don't apply it yourself.

## Commands

```bash
pnpm check                              # lint (incl. architecture boundaries) + typecheck + unit tests
E2E_PORT=<port> pnpm test:e2e           # Playwright on a prod build; your slice's port: roadmap §7
pnpm exec vitest run <path>             # one unit test file while iterating
E2E_PORT=<port> pnpm exec playwright test <file>
```

- **No `node_modules`** (any checkout, including every new worktree): run `pnpm install --frozen-lockfile` first. The Next.js docs that AGENTS.md requires live there. First e2e run on a machine: `pnpm exec playwright install chromium`.
- **e2e starts its own server on `E2E_PORT`** and fails with "already used" if the port is busy. Every Playwright command, including single files, needs your `E2E_PORT`, written as `E2E_PORT=<port> pnpm …` (the form the permission allowlist matches). On "already used", another session holds the port: stop and report; never kill its server.

## Architecture

Follow Clean Architecture's dependency rule: `app → presentation → composition → infrastructure → application → domain`. ESLint enforces the boundaries. A lint failure on an import means the design is wrong: add a port, never loosen the rule.

- `src/domain/` owns the Task model (exactly four attributes: title, priority, dueDate, status), the allowed priorities and statuses, invariants, and the pure ordering rules in `ordering.ts`. It also owns the Tag model (`domain/tag/`: id and name). Tags are never a task attribute; task–tag links live outside both (D-12). It imports only `domain/`: no other layer, no npm package.
- `src/application/` owns task and tag operations and query behaviour: one factory use case per operation (`make<Verb><Noun>`, ADR-013). It also owns the interfaces it needs (the `TaskRepository`, `TagRepository`, `Clock` and `IdGenerator` ports) and input-shape parsing (`parseInput`). Time arrives only through the injected `Clock`, and tag ids only through the injected `IdGenerator` (TD-14).
- `src/infrastructure/` implements those interfaces: the in-memory repositories and their Maps, the system clock and the random id generator. Map access and the storage representation stay private to the adapter.
- `src/composition/` is the entry point that wires adapters to the use cases: `container.ts` for the app, `buildContainer(deps)` for wired tests (`{ tasks, clock }` today; `{ tasks, clock, tags, ids }` from PR-00d on). No other code chooses implementations.
- `src/presentation/` and `src/app/` are thin adapters (Server Actions, route handlers, components). HTTP-only parsing (PATCH body, TD-06 query combinations, path decoding, the tagging body) lives in `presentation/<feature>/http/` (`task/http/`, `tag/http/`); `app/api/**/route.ts` only delegates. Presentation never imports `infrastructure/`. The UI never filters, sorts or decides "overdue"; it renders what a use case returns.

Introduce a new abstraction only when it clarifies a boundary or serves a real caller. A single `TaskService` isn't used, because parallel slices need one file per operation (ADR-013).

## Behaviour to preserve

- **Identity:** titles are unique and *are* the identity. Every title comparison goes through `toTaskKey()` (D-01). Never compare raw titles; never add a surrogate id (ADR-011). A duplicate create must leave the original task intact.
- **Validation:** the public boundary is the use case. Each use case parses its own `unknown` input with `parseInput` and a strict schema (unknown fields rejected), so the UI and the API get identical checks. `presentation/<feature>/http/` parses only HTTP shapes on top, and never lets a body override a path value. Handle missing or blank titles explicitly. Priorities are exact uppercase (D-05); due dates are ISO 8601 with an offset (D-06).
- **No leaks (NFR-03):** protect stored state from mutation through inputs **and** returned values. Copy incoming `Date`s; repositories return copies; use cases return new arrays. Pay particular attention to mutable dates.
- **Time (NFR-01):**
  - Overdue queries use the injected clock, read once per call. A task due exactly at the current time is not overdue (D-03).
  - Never call `Date.now()`, `Date()`, `new Date()` with no arguments, or `performance.now()` in `domain/` or `application/`. The same goes for `crypto.randomUUID()` and `Math.random()`: ids come from the `IdGenerator` (TD-14).
  - Never add a test-only clock, time override or seeding route to production code.
- **Ordering (NFR-04):** only through `domain/task/ordering.ts`. Overdue sorts by explicit priority rank (`PRIORITY_RANK`, HIGH to LOW; never alphabetical, never the index in `PRIORITIES`), then due date, then title tie-break (D-10). Titles compare by code unit on `toTaskKey`, never with `localeCompare` (TD-02).
- **Errors:** the core throws `ValidationError`, `NotFoundError` or `ConflictError`. Detect them with the `is*` guards, **never `instanceof`** (Next.js bundles can hold duplicate classes, ADR-008). Map them only in `presentation/shared/errors.ts`. For the same reason, keep no data in module scope (the per-bundle `container` memo is fine); process data lives only in `globalThis.__taskManagerRepos`.

## Next.js specifics

- **Request-time data (Cache Components):** store reads, `searchParams` and other request data run inside `<Suspense>`. Pass the `searchParams` promise down from `app/page.tsx` and await it in the suspended child. Call `await connection()` before store reads, including in GET route handlers, or the data is frozen at build time.
- **After a write:** Server Actions call `refresh()`. Route handlers never do, because it throws there.
- **Server Actions are for our UI only.** External callers use `app/api/*`, following `openapi.yaml`.

## Scope and decisions

- Build only what a requirement (FR/NFR/D) or technical decision (TD) cites. Binding exclusions:
  - the brief's **Out of scope** list: no edit, rename, delete or reopen; no new status or priority value; no UI or API features beyond the thin entry points; no auth, ownership, concurrent access or persistence technology. The Task model fixes four attributes, so no new attribute (ADR-011);
  - for tags (D-17): no tag rename or delete, no untagging, no tag attribute beyond the name, no filtering of the tag list, no tagging at task creation, no combining the tag query with other queries;
  - spec §13: no pagination, no `GET` for one task, no generic filtering, no media-type checks.
- **TDs:** a decision in your task brief or from the product owner wins. Otherwise use the spec's recommended option and say so. If a request implies a different option, name the TD and the cons the spec lists for it, and ask.
- **Open questions (OQ-##):** keep the provisional behaviour in the brief, or the roadmap §2 default.
- **If a request contradicts the brief** (out of scope, or a D-## rule) **or settles an OQ**, don't silently comply or refuse. Name the ID, state the consequence (roadmap §2, spec §12; for example, OQ-02 "reject" means PR-03 has to be re-planned), and ask. Only the product owner decides. Edit the brief only when they explicitly ask in this session: add a D-## row and a changelog entry, and update the roadmap §2 gate.
- **Dependencies:** none added or upgraded inside a slice. That includes Next.js upgrade reminders from `next dev` or `next build`: decline them and report the reminder. Dependency changes get their own PR with an ADR row.

## Working in this repo

- **Before editing**, state the expected behaviour and which layer owns it, citing the requirement or decision IDs.
  - Surface ambiguities so we can agree on the behaviour.
  - In an unattended slice, the slice card is the agreed behaviour. If it's ambiguous, stop and report instead of guessing.
- **Your role decides how the rules below apply.**
  - *Slice agent* (given a PR-XX): the ownership, branch and stop rules apply literally.
  - *Orchestrator* (on `main`, between waves): review slice PRs, run the full suite, do doc-sync and edit shared docs per roadmap §4 and §7, and nothing else. Never merge slices into `main` locally (roadmap §7).
  - *Interactive session with the product owner*: treat these rules as defaults, and ask before touching files outside the current slice. Sessions without a slice use `E2E_PORT=3100`, one session per port.
- **Keep changes focused.** One PR = one roadmap slice, on branch `slice/pr-XX` from `main`. Slice agents never merge or push to `main`. Slices reach `main` through GitHub PRs, which the product owner merges (or asks the orchestrator to merge).
- **Ownership:** your slice card's **Owns** list and the roadmap §5 matrix are the only ownership source, plus one appended entry in each file listed under "Shared, append-only", with the import lines that entry needs (add only; never edit or reorder existing lines). Any other file (`package.json`, the lockfile, `AGENTS.md`, a new shared helper, `ARCHITECTURE.md`, `openapi.yaml`): stop and report. List shared-doc changes for the doc-sync step (roadmap §4). If Next.js regenerates `AGENTS.md`, leave it out of your commit and mention it in the report (this overrides AGENTS.md's own advice to commit it).
- **Verify behaviour through the public application API.** Wired-use-case tests in `src/composition/*.test.ts` drive the use cases with the in-memory repository and a fixed clock. Use the other levels only where the spec matrix (§10.3) names them:
  - domain unit tests for pure rules and boundaries;
  - input-boundary tests in `src/application/**/*.test.ts` (parsing only);
  - the repository contract for storage behaviour;
  - e2e for journeys and API behaviour.
- **For behaviour changes**, add or update a focused, tagged test, then run the full suite: `pnpm check` **and** `E2E_PORT=<port> pnpm test:e2e`.
  - Vitest: the `describe` title starts with the IDs, double-quoted, e.g. `describe("FR-04 / D-03: isOverdue", …)`.
  - Playwright: `test("…", { tag: ["@FR-04", "@new"] }, …)`. `@new` and `@regression` are e2e-only.
  - All tests in an e2e run share one server and its data. Give each title a random suffix (copy the `uniqueTitle()` pattern; don't add a shared helper). Assert relative order only. Fixed dates: `2000-01-01T00:00:00Z` is always overdue and `2100-01-01T00:00:00Z` never is, valid while OQ-02 allows past dates.
- **Done** means:
  - tagged tests;
  - `pnpm check` and the full e2e suite green (never skip, weaken or `.only` a test);
  - work committed on your branch.

  Don't push or open the PR unless your brief asks; roadmap §7 briefs do. Put the PR body, following `.github/pull_request_template.md`, in your report.
- **Report** what changed (files, requirement IDs), what you verified (commands and results), defaults assumed for open TDs/OQs, and any trade-off worth discussing.
