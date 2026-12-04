# Delivery Roadmap: Task and tag operations

Dec 4, 2026 · **Status: v0.2.2. Complete: every wave is merged.** Built with the `pr-roadmap` skill from [TECH-SPEC v0.3.4](../specs/TECH-SPEC.md) and [BRIEF v0.4](../product/BRIEF.md).

> Wave 0's decisions were signed off by the product owner (ADR-014 to ADR-022). Waves 0b, 1 and 2 were built on defaults (ADR-023 to ADR-030, pending sign-off). The remaining TDs and OQs are still open: every slice below names the decisions that gate it and the **default** to use if a decision is still open when the slice starts.
>
> **Test-tag notation on cards:** for Playwright tests, `@ID` is the `tag` option. For Vitest tests, the same IDs go in the `describe` title (CLAUDE.md), for example `describe("FR-05 / D-12: createTag", …)`.

## 1. Summary

**10 slices in 4 waves.** Each wave's slices share no files (except declared append-only entries and their imports), so they can run as parallel `slice-builder` agents, each in its own git worktree. Tags (FR-05 to FR-08) run alongside the task features: a small tag foundation goes first (Wave 0b), the tag core and API join Wave 1, and the tags UI joins Wave 2.

```mermaid
flowchart LR
  subgraph W0["Wave 0: foundation (merged)"]
    A["PR-00a Core foundation"]
    B["PR-00b API foundation"]
    C["PR-00c UI foundation"]
  end
  subgraph W0b["Wave 0b: tag foundation (merged)"]
    T0["PR-00d Tag foundation<br/>Tag, port, contract, IdGenerator, container deps"]
  end
  subgraph W1["Wave 1: features (merged)"]
    D["PR-01 FR-02 Complete"]
    E["PR-02 FR-03 List by priority"]
    F["PR-03 FR-04 Overdue"]
    T1["PR-05 FR-05–08 Tags core + API"]
  end
  subgraph W2["Wave 2: integration + tags UI (merged)"]
    G["PR-04 Cross-feature journeys + regression tagging"]
    T2["PR-06 Tags UI"]
  end
  A & B & C --> T0
  T0 --> D & E & F & T1
  D & E & F & T1 --> G
  D & T1 --> T2
```

**Critical path:** done. Every wave and its doc-sync is merged. Nothing in a wave waits on anything else in that wave.

**Why Wave 0b exists:** PR-00d changes the `buildContainer` deps type to `{ tasks, clock, tags, ids }`. If that happened inside Wave 1, the wired tests PR-01 to PR-03 write against `{ tasks, clock }` would stop compiling at merge (TECH-SPEC §14.7).

**Already delivered:**
- Step 1: FR-01 behaviour (D-01, D-05, D-06, D-07), the repository contract for insert and list, and the input-boundary tests.
- Wave 0 (PRs #1, #2, #3): the FR-01 deltas, ordering rules, clock lint, Problem Details, query dispatch, view registry and `<LocalTime>`.
- Wave 0b (PR #5): the tag foundation.
- Wave 1 (PRs #9, #7, #6, #8): FR-02, FR-03, FR-04, and tags through the core and API. Built as stacked PRs on the docs PR (#4) and PR-00d; all merged on Dec 4, 2026.
- Wave 2 (PRs #12, #13): the cross-feature journeys, regression tagging and the tags UI. A cleanup PR (#11) fixed the drift-check r4 code findings in parallel.

## 2. Gating decisions

| Decision | Blocks | Default if undecided at start |
|---|---|---|
| TD-01, TD-02, TD-08, TD-10 | PR-00a | **Signed off** (B, C, B, C; ADR-014, 015, 018, 020) |
| TD-06, TD-07, TD-12 | PR-00b | **Signed off** (C, C, A; ADR-016, 017, 022) |
| TD-09, TD-11 | PR-00c | **Signed off** (A, B; ADR-019, 021) |
| TD-13 link storage, TD-14 id generation | PR-00d | C, B |
| TD-03 atomic update, TD-05 resource identity | PR-01 | B, B |
| **OQ-05** `.`/`..` titles | PR-01 (expectations of the e2e limit test) | Accepted limitation: test asserts it is documented, not rejected |
| **OQ-04** title max length | PR-01 (long-title API test) | No limit: test documents `431` for an oversized title |
| TD-04 query location | PR-02, PR-03, PR-05 | A (in use cases) |
| **OQ-02** past due dates (R-1) | PR-03 (merged) | Allowed, and shipped that way. **A "reject" decision now means rework:** FR-01 needs the Clock, and the FR-04 e2e tests need another way to create overdue tasks (TECH-SPEC R-1). |
| **OQ-03** overdue tie-break | PR-03 | Title, A to Z (D-10) |
| TD-15 tagging API, TD-16 by-tag API | PR-05 | A, A |
| **OQ-06** tagging twice | PR-05 | Rejected: `409`, no change |
| **OQ-07** order within a status group | PR-05 | D-04 order: due date, no due date last, then title |
| **OQ-08** unknown tag in FR-08 | PR-05 | Not found: `404` |
| TD-17 tags UI placement | PR-06 | A (everything on `/`) |
| **OQ-09** showing a task's tags | PR-06 | Not shown (tag view only). **If decided "show", rework shipped code:** `TaskView`, the openapi `Task` schema and the PR-06 rows would change. |
| **OQ-01** title normalisation | None (one function, `toTaskKey`) | Provisional D-01. If changed, the pinned ordering test (PR-00a) and the case-variant link contract case (PR-00d) update in the same change (R-4, R-7). |

## 3. Slices

### Wave 0: foundation (merged)

PR-00a ([#1](https://github.com/sheltonwlsn/taskman/pull/1)), PR-00b ([#3](https://github.com/sheltonwlsn/taskman/pull/3)) and PR-00c ([#2](https://github.com/sheltonwlsn/taskman/pull/2)) merged on Dec 4, 2026. Their cards are kept for traceability.

#### PR-00a: Core foundation (ordering, clock lint, wiring) · merged

| | |
|---|---|
| Wave | 0 (parallel with PR-00b, PR-00c) |
| Delivers | Shared rules for NFR-04, D-03, D-04, D-10. NFR-01 enforcement. Enables TD-10. |
| Spec | §3.1, §3.4, §10.2, §11; TD-01, TD-02, TD-08, TD-10 |
| Depends on | – |
| Gated by | TD-01, TD-02, TD-08, TD-10 (signed off) |
| Size | S (≈6 files) |

**Goal.** Pure ordering rules exist and are proven. Reading the clock in the core fails lint. The container can be built with an injected clock for tests.

**Owns:**
- `src/domain/task/task.ts` (fix the TD-01 comment only)
- `src/domain/task/ordering.ts` and `ordering.test.ts` (new): `PRIORITY_RANK`, `compareBySeverity`, `compareByDueDateNullsLast`, `compareByTitleKey`, `isOverdue`
- `eslint.config.mjs`: the TD-08 `no-restricted-syntax` rule for `src/domain/**` and `src/application/**`
- `src/composition/container.ts`: export `buildContainer({ tasks, clock })`; the default `getContainer()` wires `systemClock`
- `src/composition/lint-rules.test.ts` (new): lints a planted `Date.now()` snippet with the project config and expects an error

**Tests (delivered):**
- [x] domain `ordering.test.ts`: `isOverdue` returns false when the due date equals now and true at 1 ms before (`FR-04 / D-03`)
- [x] domain: severity ordering puts **MEDIUM before LOW** (`NFR-04`)
- [x] domain: nulls last (`D-04`); title tie-break pinned for the current `toTaskKey` (`D-04 / D-10`)
- [x] `lint-rules.test.ts`: `Date.now()`, `Date()`, `new Date()` and `performance.now()` are rejected in the core, and `new Date(x)` is allowed (`NFR-01`)

#### PR-00b: API foundation (Problem Details, strict input, query dispatch) · merged

| | |
|---|---|
| Wave | 0 (parallel with PR-00a, PR-00c) |
| Delivers | FR-01 deltas (§4: strict input, bare `201`), D-08 / TD-07 error format, NFR-02 malformed JSON, the TD-06 dispatch skeleton |
| Spec | §4, §8, §8.2 to §8.5; TD-06, TD-07, TD-12 |
| Depends on | – |
| Gated by | TD-06, TD-07, TD-12 (signed off) |
| Size | M (≈9 files) |

**Goal.** The API speaks the contract in `openapi.yaml`: create returns a bare Task; collections return `{ data }`; errors are `application/problem+json`; unknown fields and malformed JSON return `400`; `GET /api/tasks` validates parameters through a dispatch table.

**Owns:** `parse-input.ts`, `create-task.ts` (+test), `presentation/shared/errors.ts`, `presentation/task/http/query.ts` and `responses.ts` (new), `app/api/tasks/route.ts`, `e2e/tasks.spec.ts` split into `e2e/fr-01-create.spec.ts` and `e2e/api-conventions.spec.ts`, `README.md`.

**Tests (delivered):**
- [x] input: an unknown field is rejected and keyed by its name (`FR-01 / NFR-02`)
- [x] e2e API: create returns `201` with a bare Task; a duplicate returns `409` problem+json with `code: CONFLICT` (`@FR-01`, regression)
- [x] e2e API: malformed JSON returns `400` problem+json, not `500` (`@NFR-02`)
- [x] e2e API: partial, repeated, empty and case-variant parameters return `400`, listing the supported combinations (`@FR-03 @NFR-02`; TD-06)

#### PR-00c: UI foundation (component split, view selector, LocalTime) · merged

| | |
|---|---|
| Wave | 0 (parallel with PR-00a, PR-00b) |
| Delivers | Entry points: TD-09 view plumbing, the TD-11 defect fix, optimistic create only in `view=all` (§9.2) |
| Spec | §9; TD-09, TD-11 |
| Depends on | – |
| Gated by | TD-09, TD-11 (signed off) |
| Size | M (≈11 files) |

**Goal.** `TasksPanel` is split into focused components. The page reads `searchParams` and resolves a view through a **view registry** with only `all` registered. Dates render through `<LocalTime>` with no hydration mismatch or flash.

**Owns:** `src/app/page.tsx`; `src/presentation/task/components/*` (`CreateTaskForm` with `PendingTasksProvider`, `TaskList`, `TaskRow`, `ViewSelector`, `LocalTime`, `tasks-section.tsx`, `views.ts`, `views/all-view.tsx`; `tasks-panel.tsx` removed); `e2e/entry-points.spec.ts` (new).

**Contract to preserve (for later slices too):** the accessible names "Title", "Priority", "Due date (optional)", "Add task"; a list labelled "Tasks"; row text with the title, priority, status and "No due date"; the Title field cleared after a successful create; `aria-describedby` and `aria-invalid` on field errors. Later slices added: the navigation "Task views" with links "All tasks", "By priority", "Overdue" and "By tag" (PR-00c, PR-02, PR-03, PR-06); the navigation "Priorities" (PR-02); "Complete" (PR-01); "Tag name", "Create tag", "Tag task", "Tag", "Apply tag", the list "Tags" and the navigation "Choose a tag" (PR-06). Empty views say "No tasks to show.". **This is the single list of pinned names**; TECH-SPEC §14.6 points here.

**Tests (delivered):**
- [x] e2e: with `timezoneId: "Pacific/Auckland"` and `locale: "ja-JP"`, a task with a due date shows local time and the console has no hydration errors (`@TD-11`)
- [x] e2e: local time is in place before React loads (no flash) (`@TD-11`)
- [x] e2e: an unknown `view` falls back to all tasks (`@TD-09`)

### Wave 0b: tag foundation (merged)

#### PR-00d: Tag foundation (Tag, storage port, ids, container deps) · merged ([#5](https://github.com/sheltonwlsn/taskman/pull/5))

| | |
|---|---|
| Wave | 0b (alone) |
| Delivers | Shared tag rules and storage: D-12 (name rules and uniqueness), D-16 (status rank), TD-13 (port, adapter, contract), TD-14 (IdGenerator and lint). The final `buildContainer` deps for TD-10. |
| Spec | §14.1, §14.2, §14.3, §14.7, §10.2; TD-13, TD-14 |
| Depends on | Wave 0 (merged) |
| Gated by | TD-13, TD-14 (defaults in §2) |
| Size | M (≈13 files, most of them small) |

**Goal.** The Tag entity and its storage exist, and a contract proves them. Ids come from an injected generator, and random ids in the core fail lint. `buildContainer` takes `{ tasks, clock, tags, ids }`, so Wave 1 writes wired tests against the final deps. No tag use cases yet.

**Owns:**
- `src/domain/tag/tag.ts` and `tag.test.ts` (new): `Tag`, `createTag({ id, name })`, `toTagKey(name)`
- `src/domain/task/ordering.ts` and `ordering.test.ts`: add `STATUS_RANK` and `compareByStatusPendingFirst` (existing exports unchanged)
- `src/application/shared/ports.ts`: add the `IdGenerator` port
- `src/application/tag/tag-repository.ts` (new): the `TagRepository` port of §14.2
- `src/infrastructure/persistence/tag-repository.contract.ts` (new)
- `src/infrastructure/persistence/in-memory/in-memory-tag-repository.ts` and `in-memory-tag-repository.test.ts` (new; the test runs the contract)
- `src/infrastructure/system/random-id-generator.ts` (new): `crypto.randomUUID()`
- `eslint.config.mjs`: the TD-14 rules of TECH-SPEC §14.3. Extend the TD-08 `no-restricted-syntax` block (`crypto.randomUUID()`, `crypto.getRandomValues()`, `Math.random()`), and add `crypto`, `node:crypto`, `uuid` and `nanoid` **to the existing `application/` boundary patterns** (a second `no-restricted-imports` entry would replace the boundary rule).
- `src/composition/lint-rules.test.ts`: cases for the TD-14 bans, plus one proving an `application/` layer-boundary import still fails
- `src/composition/container.ts`: `ContainerDeps` gains `tags` and `ids`; the process-wide store adds a missing `tags` member to an existing object (TECH-SPEC §14.7); `getContainer()` wires `randomIdGenerator`. No new container entries.

**New tests detect errors with the `is*` guards or `code`, never class identity** (CLAUDE.md, drift r2 #12).

**Must not touch:** any task use case, presentation, `app/`, e2e files.

**Tests (TECH-SPEC §10.3):**
- [x] domain `tag.test.ts`: `describe("FR-05 / D-12: createTag")`: trims the name; a blank or whitespace-only name is a `ValidationError` on `name`; `toTagKey` ignores case and surrounding whitespace
- [x] domain `ordering.test.ts`: `describe("FR-08 / D-16: compareByStatusPendingFirst")`: PENDING before COMPLETE
- [x] contract, run against the in-memory adapter: every §14.2 case, including the duplicate-id `Error` and case-variant links (`FR-05`, `FR-06`, `FR-07`, `FR-08`, `NFR-03`)
- [x] `lint-rules.test.ts`: `describe("TD-14: …")`: every §14.3 call and import ban fires in `domain/` and `application/`, and an `application/` layer-boundary import still fails
- [x] The full existing suite still passes (no e2e changes)

### Wave 1: features (merged)

#### PR-01: FR-02 Complete a task · merged ([#9](https://github.com/sheltonwlsn/taskman/pull/9))

| | |
|---|---|
| Wave | 1 (parallel with PR-02, PR-03, PR-05) |
| Delivers | FR-02 (all criteria), D-02, D-01 lookup, D-11 (PATCH carries a body), TD-03, TD-05 |
| Spec | §3.2, §5, §8.1; TD-03, TD-05 |
| Depends on | Wave 0, PR-00d |
| Gated by | TD-03, TD-05, OQ-04, OQ-05 (defaults in §2) |
| Size | L (≈12 files; it's the only slice that changes the task repository port) |

**Owns:**
- `src/domain/task/lifecycle.ts` and its test (new): `completeTask`
- `src/application/task/task-repository.ts`, `src/infrastructure/persistence/task-repository.contract.ts`, `src/infrastructure/persistence/in-memory/in-memory-task-repository.ts`: `update(title, change)`
- `src/application/task/complete-task.ts` (new)
- `src/composition/fr-02-complete.test.ts` (new)
- `src/presentation/task/http/complete.ts` (new): strict PATCH body schema and path decoding
- `src/app/api/tasks/[title]/route.ts` (new)
- `src/presentation/task/actions.ts`: `completeTaskAction`
- `src/presentation/task/components/task-row.tsx`: the Complete button and its optimistic flip
- `e2e/fr-02-complete.spec.ts` (new)

**Shared, append-only:** `src/composition/container.ts`: one entry (`completeTask: makeCompleteTask(deps)`) plus its import.

**Tests:** every FR-02 row of TECH-SPEC §10.3:
- [x] domain and wired: becomes COMPLETE; already COMPLETE returns `ConflictError` with no change; unknown title returns `NotFoundError` with no change; case-insensitive lookup
- [x] contract: atomic update; a key change throws a plain `Error`; returns a copy
- [x] e2e API: `200`, `404`, `409`, extra field returns `400`, `status: PENDING` returns `400`, a PATCH with no body returns `400` (D-11); a malformed escape is pinned as the framework's plain-text `500` (documented limit, TECH-SPEC §8.1); an encoded `/`, `%` or space in the title works; `.`/`..` and an oversized title are pinned as documented limits
- [x] e2e UI: the Complete button flips the row; COMPLETE rows have no button

#### PR-02: FR-03 List by priority · merged ([#7](https://github.com/sheltonwlsn/taskman/pull/7))

| | |
|---|---|
| Wave | 1 (parallel with PR-01, PR-03, PR-05) |
| Delivers | FR-03 (all criteria), D-04, D-05, NFR-03 |
| Spec | §3.3, §3.5, §6; TD-04, TD-06 |
| Depends on | Wave 0, PR-00d |
| Gated by | TD-04 |
| Size | M (≈6 files) |

**Owns:**
- `src/application/task/list-tasks-by-priority.ts` (new)
- `src/composition/fr-03-list-by-priority.test.ts` (new)
- `src/presentation/task/components/views/priority-view.tsx` (new)
- `e2e/fr-03-list-by-priority.spec.ts` (new)

**Shared, append-only** (each entry plus the import lines it needs):
- `container.ts`: one entry
- `http/query.ts`: one dispatch entry
- `presentation/task/queries.ts`: one function
- `components/views.ts`: one registration

**Fixtures:** COMPLETE tasks are built directly (`{ ...createTask(…), status: "COMPLETE" }`, then `insert`). `completeTask` doesn't exist until PR-01 merges.

**Tests:** every FR-03 row of §10.3 except the e2e COMPLETE-exclusion check, which moves to PR-04 because it needs FR-02:
- [x] wired: only PENDING; only that priority; D-04 order; NFR-03 copy
- [x] e2e API and UI: the happy path (tasks of another priority are absent; relative D-04 order); an invalid priority returns `400`, naming HIGH, MEDIUM and LOW
- [x] e2e UI: `view=priority` with an invalid `priority` shows the selector, no list, and the D-05 message (TD-09)

#### PR-03: FR-04 Get overdue tasks · merged ([#6](https://github.com/sheltonwlsn/taskman/pull/6))

| | |
|---|---|
| Wave | 1 (parallel with PR-01, PR-02, PR-05) |
| Delivers | FR-04 (all criteria), NFR-01, NFR-03, NFR-04 (applied), D-03, D-10 |
| Spec | §3.4, §7; TD-04 |
| Depends on | Wave 0, PR-00d |
| Gated by | **OQ-02 (R-1)**, OQ-03, TD-04 |
| Size | M (≈6 files) |

**Owns:**
- `src/application/task/get-overdue-tasks.ts` (new)
- `src/composition/fr-04-overdue.test.ts` (new)
- `src/presentation/task/components/views/overdue-view.tsx` (new)
- `e2e/fr-04-overdue.spec.ts` (new)

**Shared, append-only:** the same four files as PR-02, one entry each plus the import lines it needs.

**Fixtures:** COMPLETE tasks are built directly, as in PR-02.

**Tests:** every FR-04 row of §10.3 except "completing removes it from the view", which moves to PR-04:
- [x] wired, with a fixed clock: strict boundary; severity order with MEDIUM before LOW; then due date; then D-10; excludes tasks with no due date and COMPLETE tasks; NFR-03 copy
- [x] e2e API and UI: a task due in 2000 is listed; one due in 2100 isn't

#### PR-05: FR-05 to FR-08 Tags core and API · merged ([#8](https://github.com/sheltonwlsn/taskman/pull/8))

| | |
|---|---|
| Wave | 1 (parallel with PR-01, PR-02, PR-03) |
| Delivers | FR-05, FR-06, FR-07, FR-08 through the core and the HTTP API; D-12 to D-17; NFR-02, NFR-03 |
| Spec | §14.4, §14.5; TD-15, TD-16, TD-04 |
| Depends on | PR-00d |
| Gated by | TD-15, TD-16, TD-04, OQ-06, OQ-07, OQ-08 (defaults in §2) |
| Size | L (≈12 files) |

**Goal.** All four tag operations work through the use cases and the API in `openapi.yaml`. No UI yet.

**Owns:**
- `src/application/tag/create-tag.ts`, `list-tags.ts`, `tag-task.ts`, `list-tasks-by-tag.ts` (new)
- `src/application/tag/*.test.ts` (new; input boundary only)
- `src/composition/fr-05-08-tags.test.ts` (new)
- `src/presentation/tag/tag-view.ts` (new): `TagView`
- `src/presentation/tag/http/tags.ts` (new): the strict `{ title }` transport schema for tagging (parsed before the use case; `tagId` comes only from the path), the no-query-parameter check, handler bodies. Response helpers are imported from `@/presentation/task/http/responses`, not copied or moved.
- `src/app/api/tags/route.ts` and `src/app/api/tags/[tagId]/tasks/route.ts` (new)
- `e2e/fr-05-08-tags-api.spec.ts` (new)

**Shared, append-only:** `src/composition/container.ts`: four entries (`createTag`, `listTags`, `tagTask`, `listTasksByTag`, each `makeXxx(deps)`) plus their imports.

**Must not touch:** files owned by PR-01, PR-02 or PR-03 (in particular `http/query.ts`, `queries.ts`, `views.ts`, `task-row.tsx`, `actions.ts`), and the PR-00d files.

**Fixtures:** COMPLETE tasks are built directly, as in PR-02. The e2e happy path uses PENDING tasks only, since completing over HTTP needs PR-01.

**Tests:** every FR-05 to FR-08 row of §10.3 at the wired, input and e2e-API levels, except the D-15 completion journey (PR-04) and the UI row (PR-06):
- [x] wired: created with the fixed id; duplicate name ignoring case is a `ConflictError` with the original unchanged; a 5,000-character name works (D-13); list in creation order, NFR-03 copy
- [x] wired: tagging works; case-insensitive title; COMPLETE tasks can be tagged; unknown tag or task is a `NotFoundError` with no link; tagging twice is a `ConflictError` (OQ-06)
- [x] wired: by-tag returns only tagged tasks, PENDING before COMPLETE, D-04 order within each group (OQ-07); unknown tag is a `NotFoundError` (OQ-08); NFR-03 copy
- [x] input: missing fields and unknown fields are rejected and keyed by field (`NFR-02`)
- [x] e2e API: `201` bare Tag, `409`, `400` (including malformed JSON); `GET /api/tags` returns `{ data }`; tagging returns `201` with the task, `404` for an unknown tag or task, `409` when repeated, `400` for a bad body, a blank title, or a body carrying `tagId`; titles with `/`, `%`, spaces, `.` and `..` can be tagged (TD-15); by-tag returns `{ data }` in relative order and `404` for an unknown tag; a query parameter on either `GET` returns `400`; `POST /api/tasks` with a `tags` field returns `400` (D-14)

### Wave 2: integration and tags UI (merged)

#### PR-04: Cross-feature journeys and regression tagging · merged ([#12](https://github.com/sheltonwlsn/taskman/pull/12))

| | |
|---|---|
| Wave | 2 (parallel with PR-06) |
| Delivers | The cross-FR criteria removed from Wave 1, and regression tagging (§10.1) |
| Depends on | PR-01, PR-02, PR-03, PR-05 |
| Size | S |

**Owns:**
- `e2e/journeys.spec.ts` (new):
  - FR-03: a COMPLETE task never appears in the priority view (API and UI);
  - FR-04: completing an overdue task removes it from the overdue view;
  - FR-08 / D-15: completing a tagged task keeps it in the tag's list, now in the COMPLETE group (API). Tag it `@FR-08 @D-15 @D-16`.
- Fixing one tag in `e2e/fr-05-08-tags-api.spec.ts` (drift r4 #13): the within-group order test carries `@D-16` but uses PENDING tasks only; re-tag it `@FR-08 @OQ-07`.
- Re-tagging the Wave 0, 0b and 1 e2e tests from `@new` to `@regression`, across those e2e files only (no other edits to them). PR-06's e2e file is not re-tagged here.

**Tests:**
- [x] the three journeys above
- [x] the full suite is green on merged `main`

#### PR-06: FR-05 to FR-08 Tags UI · merged ([#13](https://github.com/sheltonwlsn/taskman/pull/13))

| | |
|---|---|
| Wave | 2 (parallel with PR-04) |
| Delivers | The UI entry point for FR-05 to FR-08; TD-17 |
| Spec | §14.6, §9.1; TD-17, TD-09 |
| Depends on | PR-05 (tag use cases), PR-01 (`task-row.tsx` with the Complete button) |
| Gated by | TD-17, OQ-09 (defaults in §2) |
| Size | M (≈11 files) |

**Goal.** From `/`, a user can create a tag, see all tags, tag a task from its row, and open `/?view=tag&tag={id}` to see that tag's tasks.

**Owns:**
- `src/presentation/tag/actions.ts` (new): `createTagAction`, `tagTaskAction`
- `src/presentation/tag/queries.ts` (new): `getTagViews`, `getTaskViewsByTag`
- `src/presentation/tag/components/*` (new): the Tags section (input "Tag name", button "Create tag", tag list), and a client context that gives rows the tag list
- `src/presentation/task/components/views/by-tag-view.tsx` (new, `optimisticCreate: false`): the tag picker and list. No `tag`: picker only, no message. Unknown `tag`: picker, no list and a message.
- `src/presentation/task/components/task-row.tsx` and `task-list.tsx`: the row's on-demand tag control. Also (drift r4 #2): an empty filtered view must not say "No tasks yet." when tasks exist; give `TaskList` neutral text or an `emptyText` prop, and keep the empty-view assertion in `fr-03-list-by-priority.spec.ts` meaningful. (button "Tag task" reveals a select "Tag" and a button "Apply tag"; hidden on pending rows and when no tags exist; conflict and not-found messages on the row)
- `src/app/page.tsx`: render the Tags section and the tag-list provider, inside `<Suspense>`
- `e2e/fr-05-08-tags-ui.spec.ts` (new)

**Shared, append-only:** `src/presentation/task/components/views.ts`: one registration (`byTagView`) plus its import.

**Contract to preserve:** the PR-00c contract above (the single list of pinned names) and PR-01's Complete button. The closed row control adds no text that existing tests match rows on: it shows only its "Tag task" button. New tests locate the new names with `exact: true`.

**Tests:**
- [x] e2e UI: create a tag and see it listed; a duplicate shows the D-12 message (`@FR-05 @FR-06`)
- [x] e2e UI: tag a task from its row; `view=tag` lists it (`@FR-07 @FR-08`)
- [x] e2e UI: an unknown `tag` shows the picker, no list and a message (`@FR-08 @TD-09`)

## 4. Doc-sync step (orchestrator, between waves)

Shared docs are **not** edited by parallel slices; they'd conflict. After each wave's PRs are merged on GitHub, the orchestrator (a single session) does the following, in one docs PR:
1. Adds ADR rows to `ARCHITECTURE.md` for the TDs that wave implemented, marked "signed off" or "default, pending sign-off".
2. Updates the ARCHITECTURE directory map, the request-flow text and the error table.
3. Reconciles `openapi.yaml` and `README.md` with the shipped routes.
4. Runs `pnpm check` and `E2E_PORT=3100 pnpm test:e2e` on merged `main`.
5. Runs the `drift-check` skill and fixes or logs every finding before the next wave starts.

Slices list the doc changes they need in their PR description. Exception: PR-00b owned `README.md` in Wave 0. In later waves the README API table is updated at doc-sync.

## 5. File-ownership matrix

O = owns, A = one appended entry plus the import lines it needs, blank = must not touch. Wave 0 columns are history (merged).

| File | 00a | 00b | 00c | 00d | 01 | 02 | 03 | 05 | 04 | 06 |
|---|---|---|---|---|---|---|---|---|---|---|
| `domain/task/task.ts` | O | | | | | | | | | |
| `domain/task/ordering.ts` (+test) | O | | | O | | | | | | |
| `domain/task/lifecycle.ts` (+test) | | | | | O | | | | | |
| `domain/tag/tag.ts` (+test) | | | | O | | | | | | |
| `eslint.config.mjs` | O | | | O | | | | | | |
| `composition/container.ts` | O | | | O | A | A | A | A | | |
| `composition/lint-rules.test.ts` | O | | | O | | | | | | |
| `composition/fr-0N-*.test.ts` | | | | | O (02) | O (03) | O (04) | O (05-08) | | |
| `application/shared/parse-input.ts` | | O | | | | | | | | |
| `application/shared/ports.ts` | | | | O | | | | | | |
| `application/task/create-task.ts` (+test) | | O | | | | | | | | |
| `application/task/task-repository.ts` | | | | | O | | | | | |
| `application/task/complete-task.ts` | | | | | O | | | | | |
| `application/task/list-tasks-by-priority.ts` | | | | | | O | | | | |
| `application/task/get-overdue-tasks.ts` | | | | | | | O | | | |
| `application/tag/tag-repository.ts` | | | | O | | | | | | |
| `application/tag/*` use cases (+input tests) | | | | | | | | O | | |
| `infrastructure/persistence/*` task contract and adapter | | | | | O | | | | | |
| `infrastructure/persistence/*` tag contract and adapter (+test) | | | | O | | | | | | |
| `infrastructure/system/random-id-generator.ts` | | | | O | | | | | | |
| `presentation/shared/errors.ts` | | O | | | | | | | | |
| `presentation/task/http/query.ts` | | O | | | | A | A | | | |
| `presentation/task/http/responses.ts` | | O | | | | | | | | |
| `presentation/task/http/complete.ts` | | | | | O | | | | | |
| `presentation/task/actions.ts` | | | | | O | | | | | |
| `presentation/task/queries.ts` | | | | | | A | A | | | |
| `presentation/task/components/*` (split) | | | O | | | | | | | |
| `components/task-row.tsx` | | | O | | O¹ | | | | | O¹ |
| `components/task-list.tsx` | | | O | | | | | | | O¹ |
| `components/views.ts` | | | O | | | A | A | | | A |
| `components/views/priority-view.tsx` | | | | | | O | | | | |
| `components/views/overdue-view.tsx` | | | | | | | O | | | |
| `components/views/by-tag-view.tsx` | | | | | | | | | | O |
| `presentation/tag/tag-view.ts`, `presentation/tag/http/*` | | | | | | | | O | | |
| `presentation/tag/actions.ts`, `queries.ts`, `components/*` | | | | | | | | | | O |
| `app/page.tsx` | | | O | | | | | | | O¹ |
| `app/api/tasks/route.ts` | | O | | | | | | | | |
| `app/api/tasks/[title]/route.ts` | | | | | O | | | | | |
| `app/api/tags/**` | | | | | | | | O | | |
| `e2e/tasks.spec.ts` → `fr-01-create`, `api-conventions` | | O | | | | | | | A² | |
| `e2e/entry-points.spec.ts` | | | O | | | | | | A² | |
| `e2e/fr-0N-*.spec.ts` | | | | | O | O | O | | A² | |
| `e2e/fr-05-08-tags-api.spec.ts` | | | | | | | | O | A² | |
| `e2e/fr-05-08-tags-ui.spec.ts` | | | | | | | | | | O |
| `e2e/journeys.spec.ts` | | | | | | | | | O | |
| `README.md` | | O | | | | | | | | |
| `ARCHITECTURE.md`, `openapi.yaml` | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync |

¹ Different waves own the same file in turn: PR-00c created `task-row.tsx`, `task-list.tsx` and `page.tsx`; PR-01 adds the Complete button in Wave 1; PR-06 adds the tag control in Wave 2.
² Tag changes only (`@new` → `@regression`).

## 6. Coverage

| Requirement or matrix row (TECH-SPEC §10.3) | Slice |
|---|---|
| FR-01 behaviour and deltas | Delivered (step 1, PR-00b) |
| FR-02, every row | PR-01 |
| FR-03 filter, ordering, invalid priority, copy, API and UI happy path | PR-02 |
| FR-03 / TD-06 unsupported combinations | Delivered (PR-00b) |
| FR-03 COMPLETE excluded (e2e) | PR-04 (wired-test coverage in PR-02) |
| FR-04 boundary, severity, tie-breaks | Delivered as pure rules (PR-00a) + PR-03 (applied) |
| FR-04 exclusions, fixed clock, copy, API and UI | PR-03 |
| FR-04 completing removes it from the view | PR-04 |
| FR-05 domain rules (trim, blank) | PR-00d |
| FR-05 to FR-08 storage contract (uniqueness, links, copies) | PR-00d |
| FR-05 to FR-08 wired, input and e2e API rows | PR-05 |
| FR-08 / D-16 status rank (domain) | PR-00d |
| FR-08 / D-15 completing a tagged task keeps the link | PR-04 |
| FR-05 to FR-08 UI / TD-17 | PR-06 |
| NFR-01 lint enforcement | Delivered (PR-00a); TD-14 ids: PR-00d |
| NFR-02 malformed JSON | Delivered (PR-00b) |
| Entry points / TD-11 hydration | Delivered (PR-00c) |
| D-01 to D-10 | Provisional ones (D-01, D-10) are pinned by tests in PR-00a, PR-01 and PR-03 |
| D-11 REST/OpenAPI conventions | Delivered for `POST` and errors (PR-00b); PR-01 (PATCH with a body); PR-05 (tag routes) |
| D-12 to D-17 tags | PR-00d (rules, storage), PR-05 (behaviour), PR-04 (D-15 journey), PR-06 (UI) |

## 7. Multi-agent execution

- **Agents per wave:** Wave 0 had 3, Wave 0b had 1, Wave 1 had 4 and Wave 2 had 2: 10 `slice-builder` runs in all, plus the orchestrator. None remain.
- **Brief per agent:** "Implement PR-XX from `docs/roadmap/DELIVERY-ROADMAP.md`. Defaults for undecided gates: …. When `pnpm check` and the full e2e suite pass, push `slice/pr-XX` and open a PR against `main` with `gh pr create` (no auto-merge, no reviewers)." The agent file holds everything else. The last sentence is the explicit ask that CLAUDE.md and `slice-builder` require before pushing. `git push` is an `ask` rule in `settings.json`, and `gh pr create` isn't allowlisted, so unattended slices stop at that step until the product owner approves the prompt or allows it.
- **Isolation:** each slice in its own git worktree and branch (`slice/pr-XX`), cut from `main` after the previous wave's doc-sync.
  - Run `pnpm install --frozen-lockfile` in each new worktree.
  - Each slice runs e2e on its own port via `E2E_PORT`. Every run builds and starts its own server and never reuses one already on the port: a run on a busy port fails with "already used" instead of testing another checkout's code.
  - Each port below needs matching allow rules in `.claude/settings.json` (`E2E_PORT=<port> pnpm test:e2e *` and `E2E_PORT=<port> pnpm exec playwright test *`), so slice agents run e2e without a prompt. **The rules for 3113, 3105 and 3106 are not in `settings.json` yet: the product owner adds them before Wave 0b.**

    | Slice | PR-00a | PR-00b | PR-00c | PR-00d | PR-01 | PR-02 | PR-03 | PR-05 | PR-04 | PR-06 | Orchestrator on `main` |
    |---|---|---|---|---|---|---|---|---|---|---|---|
    | `E2E_PORT` | 3110 | 3111 | 3112 | 3113 | 3101 | 3102 | 3103 | 3105 | 3104 | 3106 | 3100 (default) |
- **Delivery through pull requests:** when its checks pass, each slice pushes `slice/pr-XX` and opens a GitHub PR against `main`, with no auto-merge and no reviewers requested. The orchestrator never merges slices into `main` locally. It reviews each PR's diff against its card's **Owns** list (any file outside the list is a finding, even if the tests pass). It also runs the full suite on a throwaway branch that merges the wave's PRs, before anyone merges them. The product owner merges the PRs, or asks the orchestrator to.
- **Merge order within a wave:** any order, because ownership is disjoint. Resolve conflicts on append-only entries and their imports by keeping both sides.
- **Between waves**, once the PRs are merged, the orchestrator runs doc-sync and `drift-check` (§4).
- **Stop conditions:** a slice reports BLOCKED; a gate decided against a shipped default (for example OQ-02 "reject" or OQ-09 "show"), which now means reworking merged code; or a drift-check finding of type Missed or Strayed.

## Changelog

- **v0.1 (Dec 4, 2026):** First roadmap, from TECH-SPEC v0.2. Three spec adjustments for parallel safety, now reflected in the spec:
  - FR-03 and FR-04 fixtures build COMPLETE tasks directly;
  - `lifecycle.ts` is created by FR-02, not stubbed;
  - shared docs move to a doc-sync step.
- **v0.1.1 (Dec 4, 2026):** §7: e2e never reuses a server on its port (a busy port fails the run); each port has matching allow rules in `.claude/settings.json`.
- **v0.1.2 (Dec 4, 2026):** From drift-check re-run findings #1 and #2. D-11 is traced (PR-01 card, §6 coverage). An append-only entry may add the import lines it needs, so Wave 1 registrations compile. Header inputs updated to spec v0.2.2 and brief v0.3.
- **v0.2 (Dec 4, 2026):** From TECH-SPEC v0.3 and BRIEF v0.4.
  - Wave 0 is marked merged, with its gates signed off.
  - Tags are added: Wave 0b (PR-00d tag foundation), PR-05 in Wave 1 and PR-06 in Wave 2, with gates TD-13 to TD-17 and OQ-06 to OQ-09.
  - The §5 matrix and §6 coverage are extended.
  - PR-04 gains the D-15 journey and re-tags e2e files only (drift r2 #8).
  - §7 now delivers through GitHub PRs (product owner, Dec 4) and adds ports 3113, 3105 and 3106.
  - The orchestrator's e2e command carries `E2E_PORT=3100` (drift r2 #10).
  - Test-tag notation is explained for Vitest (drift r2 #9).
- **v0.2.1 (Dec 4, 2026):** Wave 0b and Wave 1 merged (#5, #9, #7, #6, #8); their cards are ticked. PR-01's malformed-escape test pins the framework `500` (TECH-SPEC v0.3.1).
- **v0.2.2 (Dec 4, 2026):** Wave 2 merged (#12, #13), plus the cleanup PR #11. The PR-04 and PR-06 cards are ticked, and the PR-00c contract lists the accessible names later slices added. The roadmap is complete. Wave 1 slices ran as PRs stacked on the docs PR and PR-00d; the stack was retargeted to `main` as each base merged, and shared-file conflicts were resolved by keeping both entries.