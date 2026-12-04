# CLAUDE.md

Task manager: create, complete and query tasks. Next.js 16.5 (App Router, `cacheComponents` on), TypeScript, Tailwind, pnpm, in-memory storage. Internal demo; single user; no auth.

@AGENTS.md

<!-- Draft written from the docs and revised after an independent stress test (docs/reviews/claude-md-stress-test-2026-12-04.md). Merge with the product owner's CLAUDE.md, then re-run the claude-md-stress-tester agent. -->

**State:** FR-01 (create) is built. FR-02 to FR-04 are specified but **not built**. Build in roadmap order: Wave 0 (PR-00a/b/c) merges before any FR slice. If a request maps to a slice whose "Depends on" slices aren't merged, say so and stop.

## Where the truth lives

| Question | Source |
|---|---|
| What must it do? Is X in scope? | `docs/product/BRIEF.md`: FR-##, NFR-##, decisions D-##, open questions OQ-## |
| How is it built? Which option? | `docs/specs/TECH-SPEC.md`: TD-##, test matrix (§10), change surface (§11) |
| HTTP contract | `docs/specs/openapi.yaml` |
| Layers, ADRs, playbooks | `docs/ARCHITECTURE.md` |
| Which slice, what order, which files you own | `docs/roadmap/DELIVERY-ROADMAP.md` (slice cards, §5 ownership matrix) |

Docs describe the **target**. Code that lags behind a slice that hasn't merged yet is expected, not a conflict. **Stop and report** only when two docs disagree on what to build: the brief wins on scope, the spec on design. Never fix such a conflict yourself.

## Commands

```bash
pnpm check                         # lint (incl. architecture boundaries) + typecheck + unit tests
E2E_PORT=<port> pnpm test:e2e      # Playwright on a prod build; your slice's port: roadmap §7
pnpm exec vitest run <path>        # one unit test file
E2E_PORT=<port> pnpm exec playwright test <file>
```

- **New worktree:** run `pnpm install --frozen-lockfile` first. `node_modules`, and with it the Next.js docs that AGENTS.md cites, aren't shared between worktrees. First e2e run on a machine: `pnpm exec playwright install chromium`.
- **e2e reuses any server already on its port** (outside CI). Always use your slice's `E2E_PORT` from roadmap §7, and never run e2e against a server you didn't start.

## Hard rules

1. **Layers point inward:** `app → presentation → composition → infrastructure → application → domain`.
   - `domain/` imports only `domain/`: no other layer, no npm package.
   - Only `composition/` chooses implementations: `container.ts` for the app, and `buildContainer({ tasks, clock })` in `composition/*.test.ts` for wired tests.
   - Presentation never imports `infrastructure/`.
   - A lint failure on an import means the design is wrong. Add a port; never loosen the rule.
2. **Business rules live in `domain/`**; input shape lives in `application/`. HTTP-only parsing (PATCH body, TD-06 query combinations, path decoding) lives in `presentation/task/http/`, and `app/api/**/route.ts` only delegates. The UI never filters, sorts or decides "overdue"; it renders what a use case returns.
3. **Time (NFR-01):**
   - In `domain/` and `application/`, never call `Date.now()`, `Date()`, `new Date()` with no arguments, or `performance.now()`. Take the `Clock` port.
   - Never add a test-only clock, time override or seeding route to production code.
   - Exact time boundaries are unit-tested with a fixed `Clock`.
4. **Task identity:** every title comparison goes through `toTaskKey()` (D-01). Never compare raw titles and never add a surrogate id (ADR-011).
5. **The Task has exactly four attributes** (title, priority, dueDate, status). A new field needs a brief change, and the product owner makes it, not you.
6. **Errors and bundles (ADR-008):**
   - The core throws `ValidationError`, `NotFoundError` or `ConflictError`. Detect them with the `is*` guards, **never `instanceof`**; Next.js bundles can hold duplicate classes. Map them only in `presentation/shared/errors.ts`.
   - For the same reason, keep no data in module scope. Process-wide data lives only in `globalThis.__taskManagerRepos` (`container.ts`). The per-bundle use-case wiring memo there is fine.
7. **Queries return copies** (NFR-03). Repositories return copies; use cases return new arrays.
8. **Ordering only through `domain/task/ordering.ts`** (`compareBySeverity`/`PRIORITY_RANK`, `compareByDueDateNullsLast`, `compareByTitleKey`).
   - Severity is HIGH > MEDIUM > LOW: never alphabetical, and never the index in `PRIORITIES` (TD-01; ignore the stale "Sort by index" comment in `task.ts` until PR-00a fixes it).
   - Titles compare by code unit on `toTaskKey`, never with `localeCompare` (TD-02).
9. **Request-time data (Cache Components):**
   - Store reads, `searchParams` and other request data run inside `<Suspense>`. Pass the `searchParams` promise down from `app/page.tsx` and await it in the suspended child.
   - Call `await connection()` before store reads, including in GET route handlers, or the data is frozen at build time.
10. **After a write:** Server Actions call `refresh()`. Route handlers never do, because it throws there; they just return the response.
11. **Server Actions are for our UI only.** External callers use `app/api/*`, following `openapi.yaml`.

## Scope and decisions

- Build only what a requirement (FR/NFR/D) or a technical decision (TD) cites.
- The brief's **Out of scope** list is binding: no edit, rename, delete, reopen, auth or persistence technology.
- The spec's own exclusions (§13) are binding too: no pagination, no `GET` for one task, no generic filtering, no media-type checks.
- **TDs not yet signed off:** use the spec's recommended option and say so in the PR.
- **Open questions (OQ-##):** keep the provisional behaviour in the brief, or the roadmap §2 default (for example OQ-05).
- **If a request contradicts the brief** (out of scope, or a D-## rule) **or settles an OQ**, don't silently comply or refuse. Name the ID, state the consequence (roadmap §2, spec §12; for example, OQ-02 "reject" means PR-03 has to be re-planned), and ask.
- **Dependencies:** no new or upgraded dependency inside a slice. That includes Next.js upgrade reminders from `next dev` or `next build`: decline them and report the reminder. Dependency changes get their own PR with an ADR row.

## How slices are built

- **One PR = one roadmap slice**, on branch `slice/pr-XX` cut from `main`. Never merge or push to `main`; the orchestrator merges between waves.
- **Ownership:** your slice card's **Owns** list and the roadmap §5 matrix are the only ownership source. You may also add the single line named under "Shared, append-only". Any other file, including `package.json`, the lockfile, `AGENTS.md`, a new shared helper, `ARCHITECTURE.md` or `openapi.yaml`: stop and report.
- **Tests:** a few, high-signal tests, at the level the spec matrix (§10.3) names:
  - domain unit tests;
  - input-boundary tests in `src/application/**/*.test.ts` (parsing only; never import `infrastructure/`);
  - wired-use-case tests in `src/composition/*.test.ts` (in-memory repository plus a fixed clock);
  - the repository contract for storage behaviour;
  - e2e for journeys and API behaviour.
- **Tags:**
  - Vitest: the `describe` title starts with the IDs, double-quoted, e.g. `describe("FR-04 / D-03: isOverdue", …)`.
  - Playwright: `test("…", { tag: ["@FR-04", "@D-03", "@new"] }, …)`.
  - `@new` and `@regression` are e2e-only.
- **e2e data:** the store persists within a run, and across runs on a reused server.
  - Give every title a random suffix. Copy the `uniqueTitle()` pattern into your spec file; don't create a shared helper.
  - Assert relative order only.
  - Fixed dates: `2000-01-01T00:00:00Z` is always overdue and `2100-01-01T00:00:00Z` never is. Both are valid while OQ-02 allows past due dates.

## Definition of done (every slice)

- [ ] `pnpm check` and your slice's e2e files pass. Run the full `pnpm test:e2e` too if you touched shared UI or API code; the orchestrator runs the full suite on merged `main`.
- [ ] Every acceptance criterion in the slice card has a tagged test at the matrix's level.
- [ ] No business rule outside `domain/` or `application/`; no edits outside your owned files and declared append-only lines.
- [ ] Shared-doc changes (ADR rows, directory map, `openapi.yaml`) are listed for the doc-sync step (roadmap §4), not made.
- [ ] The PR description follows `.github/pull_request_template.md`: IDs and TDs covered, defaults assumed, OQs touched.

Templates: `docs/templates/`.
