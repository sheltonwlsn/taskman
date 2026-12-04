# Delivery Roadmap: Task operations

Dec 4, 2026 · **Status: v0.1.2, plan only, no code.** Built with the `pr-roadmap` skill from [TECH-SPEC v0.2.2](../specs/TECH-SPEC.md) and [BRIEF v0.3](../product/BRIEF.md).

> The TDs and OQs are deferred to build day. Every slice below names the decisions that gate it and the **default** to use if a decision is still open when the slice starts.

## 1. Summary

**7 slices in 3 waves.** Each wave's slices share no files (except declared append-only entries and their imports), so they can run as parallel `slice-builder` agents, each in its own git worktree.

```mermaid
flowchart LR
  subgraph W0["Wave 0: foundation (3 parallel)"]
    A["PR-00a Core foundation<br/>ordering, lint, container"]
    B["PR-00b API foundation<br/>Problem Details, strict input, query dispatch"]
    C["PR-00c UI foundation<br/>component split, views, LocalTime"]
  end
  subgraph W1["Wave 1: features (3 parallel)"]
    D["PR-01 FR-02 Complete"]
    E["PR-02 FR-03 List by priority"]
    F["PR-03 FR-04 Overdue"]
  end
  subgraph W2["Wave 2: integration"]
    G["PR-04 Cross-feature journeys + regression tagging"]
  end
  A --> D & E & F
  B --> D & E & F
  C --> D & E & F
  D & E & F --> G
```

**Critical path:** Wave 0, then doc-sync, then Wave 1, then doc-sync, then PR-04. Nothing in a wave waits on anything else in that wave.

**Already delivered (step 1):** FR-01 behaviour (D-01, D-05, D-06, D-07), the repository contract for insert and list, and the input-boundary tests. FR-01 *deltas* (strict input, response format) are in PR-00b.

## 2. Gating decisions

| Decision | Blocks | Default if undecided at start |
|---|---|---|
| TD-01 severity representation, TD-02 tie-break comparison, TD-08 clock lint, TD-10 wired-use-case tests | PR-00a | Spec recommendations (B, C, B, C) |
| TD-06 query parameters, TD-07 response and error format, TD-12 media types | PR-00b | C, C, A |
| TD-09 view selection, TD-11 local dates | PR-00c | A, B |
| TD-03 atomic update, TD-05 resource identity | PR-01 | B, B |
| **OQ-05** `.`/`..` titles (proposed) | PR-01 (expectations of the e2e limit test) | Accepted limitation: test asserts it is documented, not rejected |
| **OQ-04** title max length | PR-01 (long-title API test) | No limit: test documents `431` for an oversized title |
| TD-04 query location | PR-02, PR-03 | A (in use cases) |
| **OQ-02** past due dates (R-1) | **PR-03** e2e | Allowed (current behaviour), so fixed-date e2e works. **If decided "reject", re-plan PR-03 before starting it.** |
| **OQ-03** overdue tie-break | PR-03 | Title, A to Z (D-10) |
| **OQ-01** title normalisation | None (one function, `toTaskKey`) | Provisional D-01. If changed, the pinned ordering test (PR-00a) updates in the same change. |

## 3. Slices

### Wave 0: foundation

#### PR-00a: Core foundation (ordering, clock lint, wiring)

| | |
|---|---|
| Wave | 0 (parallel with PR-00b, PR-00c) |
| Delivers | Shared rules for NFR-04, D-03, D-04, D-10. NFR-01 enforcement. Enables TD-10. |
| Spec | §3.1, §3.4, §10.2, §11; TD-01, TD-02, TD-08, TD-10 |
| Depends on | – |
| Gated by | TD-01, TD-02, TD-08, TD-10 (defaults in §2) |
| Size | S (≈6 files) |

**Goal.** Pure ordering rules exist and are proven. Reading the clock in the core fails lint. The container can be built with an injected clock for tests.

**Owns:**
- `src/domain/task/task.ts` (fix the TD-01 comment only)
- `src/domain/task/ordering.ts` and `ordering.test.ts` (new): `PRIORITY_RANK`, `compareBySeverity`, `compareByDueDateNullsLast`, `compareByTitleKey`, `isOverdue`
- `eslint.config.mjs`: the TD-08 `no-restricted-syntax` rule for `src/domain/**` and `src/application/**`
- `src/composition/container.ts`: export `buildContainer({ tasks, clock })`; the default `getContainer()` wires `systemClock`
- `src/composition/lint-rules.test.ts` (new): lints a planted `Date.now()` snippet with the project config and expects an error

**Must not touch:** anything owned by PR-00b or PR-00c.

**Tests:**
- [ ] domain `ordering.test.ts`: `isOverdue` returns false when the due date equals now and true at 1 ms before (`@FR-04 @D-03`)
- [ ] domain: severity ordering puts **MEDIUM before LOW** (`@NFR-04`)
- [ ] domain: nulls last (`@D-04`); title tie-break pinned for the current `toTaskKey` (`@D-04 @D-10`)
- [ ] `lint-rules.test.ts`: `Date.now()`, `Date()`, `new Date()` and `performance.now()` are rejected in the core, and `new Date(x)` is allowed (`@NFR-01`)

#### PR-00b: API foundation (Problem Details, strict input, query dispatch)

| | |
|---|---|
| Wave | 0 (parallel with PR-00a, PR-00c) |
| Delivers | FR-01 deltas (§4: strict input, bare `201`), D-08 / TD-07 error format, NFR-02 malformed JSON, the TD-06 dispatch skeleton |
| Spec | §4, §8, §8.2 to §8.5; TD-06, TD-07, TD-12 |
| Depends on | – |
| Gated by | TD-06, TD-07, TD-12 |
| Size | M (≈9 files) |

**Goal.** The API speaks the contract in `openapi.yaml`:
- create returns a bare Task;
- collections return `{ data }`;
- errors are `application/problem+json`;
- unknown fields and malformed JSON return `400`;
- `GET /api/tasks` validates parameters through a dispatch table. Only `{}` is supported until Wave 1 adds the other combinations.

**Owns:**
- `src/application/shared/parse-input.ts`: unknown keys are reported under their own field names
- `src/application/task/create-task.ts` (`z.strictObject`) and `create-task.test.ts`
- `src/presentation/shared/errors.ts`: a Problem Details mapper alongside `ActionResult`. **`ActionResult`'s shape is unchanged** (PR-00c depends on it).
- `src/presentation/task/http/query.ts` (new): the TD-06 dispatch table; unsupported combinations return a Problem listing the supported ones
- `src/presentation/task/http/responses.ts` (new): `json`, `problem` and collection helpers
- `src/app/api/tasks/route.ts`: delegates to the http modules
- `e2e/tasks.spec.ts`, split into `e2e/fr-01-create.spec.ts` (UI and API create journeys, updated assertions) and `e2e/api-conventions.spec.ts` (new: malformed JSON, unknown field, unsupported query combination)
- `README.md` (API table)

**Must not touch:** components, `app/page.tsx` (PR-00c); domain, lint, composition (PR-00a).

**Tests:**
- [ ] input: an unknown field is rejected and keyed by its name (`@FR-01 @NFR-02`)
- [ ] e2e API: create returns `201` with a bare Task; a duplicate returns `409` problem+json with `code: CONFLICT` (`@FR-01`, regression)
- [ ] e2e API: malformed JSON returns `400` problem+json, not `500` (`@NFR-02`)
- [ ] e2e API: `?priority=HIGH` alone, repeated, empty and case-variant parameters return `400`, listing the supported combinations (`@FR-03 @NFR-02`; TD-06)

#### PR-00c: UI foundation (component split, view selector, LocalTime)

| | |
|---|---|
| Wave | 0 (parallel with PR-00a, PR-00b) |
| Delivers | Entry points: TD-09 view plumbing, the TD-11 defect fix, optimistic create only in `view=all` (§9.2) |
| Spec | §9; TD-09, TD-11 |
| Depends on | – |
| Gated by | TD-09, TD-11 |
| Size | M (≈8 files) |

**Goal.** `TasksPanel` is split into focused components. The page reads `searchParams` and resolves a view through a **view registry** with only `all` registered; Wave 1 registers the others. Dates render through `<LocalTime>` with no hydration mismatch or flash.

**Owns:**
- `src/app/page.tsx`
- `src/presentation/task/components/*`: `CreateTaskForm`, `TaskList`, `TaskRow`, `ViewSelector`, `LocalTime`, `tasks-section.tsx`, and a `views.ts` registry. `tasks-panel.tsx` is removed.
- `e2e/entry-points.spec.ts` (new)

**Contract to preserve:** the accessible names "Title", "Priority", "Due date (optional)", "Add task", and a list labelled "Tasks". PR-00b's e2e tests rely on them.

**Must not touch:** `presentation/shared/errors.ts`, `http/*`, `app/api/*`, `e2e/tasks.spec.ts` (PR-00b); domain, lint, composition (PR-00a).

**Tests:**
- [ ] e2e: with `timezoneId: "Pacific/Auckland"` and `locale: "ja-JP"`, a task with a due date shows local time and the console has no hydration errors (Entry points, TD-11 defect fix)
- [ ] e2e: an unknown `view` falls back to all tasks (TD-09)

### Wave 1: features (start after Wave 0 is merged and doc-synced)

#### PR-01: FR-02 Complete a task

| | |
|---|---|
| Wave | 1 (parallel with PR-02, PR-03) |
| Delivers | FR-02 (all criteria), D-02, D-01 lookup, D-11 (PATCH carries a body), TD-03, TD-05 |
| Spec | §3.2, §5, §8.1; TD-03, TD-05 |
| Depends on | PR-00a, PR-00b, PR-00c |
| Gated by | TD-03, TD-05, OQ-04, OQ-05 (defaults in §2) |
| Size | L (≈12 files; it's the only slice that changes the repository port) |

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
- [ ] domain and wired: becomes COMPLETE; already COMPLETE returns `ConflictError` with no change; unknown title returns `NotFoundError` with no change; case-insensitive lookup
- [ ] contract: atomic update; a key change throws a plain `Error`; returns a copy
- [ ] e2e API: `200`, `404`, `409`, extra field returns `400`, `status: PENDING` returns `400`, a PATCH with no body returns `400` (D-11), malformed escape returns `400`; an encoded `/`, `%` or space in the title works; `.`/`..` and an oversized title are pinned as documented limits
- [ ] e2e UI: the Complete button flips the row; COMPLETE rows have no button

#### PR-02: FR-03 List by priority

| | |
|---|---|
| Wave | 1 (parallel with PR-01, PR-03) |
| Delivers | FR-03 (all criteria), D-04, D-05, NFR-03 |
| Spec | §3.3, §3.5, §6; TD-04, TD-06 |
| Depends on | PR-00a, PR-00b, PR-00c |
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
- [ ] wired: only PENDING; only that priority; D-04 order; NFR-03 copy
- [ ] e2e API and UI: the happy path (tasks of another priority are absent; relative D-04 order); an invalid priority returns `400`, naming HIGH, MEDIUM and LOW
- [ ] e2e UI: `view=priority` with an invalid `priority` shows the selector, no list, and the D-05 message (TD-09)

#### PR-03: FR-04 Get overdue tasks

| | |
|---|---|
| Wave | 1 (parallel with PR-01, PR-02) |
| Delivers | FR-04 (all criteria), NFR-01, NFR-03, NFR-04 (applied), D-03, D-10 |
| Spec | §3.4, §7; TD-04 |
| Depends on | PR-00a, PR-00b, PR-00c |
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
- [ ] wired, with a fixed clock: strict boundary; severity order with MEDIUM before LOW; then due date; then D-10; excludes tasks with no due date and COMPLETE tasks; NFR-03 copy
- [ ] e2e API and UI: a task due in 2000 is listed; one due in 2100 isn't

### Wave 2: integration

#### PR-04: Cross-feature journeys and regression tagging

| | |
|---|---|
| Wave | 2 (alone) |
| Delivers | The cross-FR criteria removed from Wave 1, and regression tagging (§10.1) |
| Depends on | PR-01, PR-02, PR-03 |
| Size | S |

**Owns:**
- `e2e/journeys.spec.ts` (new):
  - FR-03: a COMPLETE task never appears in the priority view (API and UI);
  - FR-04: completing an overdue task removes it from the overdue view.
- Re-tagging Wave 0 and 1 tests from `@new` to `@regression`, across all test files (no other edits to them).

**Tests:**
- [ ] the two journeys above
- [ ] the full suite is green on merged `main`

## 4. Doc-sync step (orchestrator, between waves)

Shared docs are **not** edited by parallel slices; they'd conflict. After each wave merges, the orchestrator (a single session) does the following:
1. Adds ADR rows to `ARCHITECTURE.md` for the TDs that wave implemented, marked "signed off" or "default, pending sign-off".
2. Updates the ARCHITECTURE directory map, the request-flow text and the error table.
3. Reconciles `openapi.yaml` and `README.md` with the shipped routes.
4. Runs `pnpm check` and `pnpm test:e2e` on merged `main`.
5. Runs the `drift-check` skill and fixes or logs every finding before the next wave starts.

Slices list the doc changes they need in their PR description. Exception: PR-00b owns `README.md` in Wave 0.

## 5. File-ownership matrix

O = owns, A = one appended entry plus the import lines it needs, blank = must not touch.

| File | 00a | 00b | 00c | 01 | 02 | 03 | 04 |
|---|---|---|---|---|---|---|---|
| `domain/task/task.ts` | O | | | | | | |
| `domain/task/ordering.ts` (+test) | O | | | | | | |
| `domain/task/lifecycle.ts` (+test) | | | | O | | | |
| `eslint.config.mjs` | O | | | | | | |
| `composition/container.ts` | O | | | A | A | A | |
| `composition/lint-rules.test.ts` | O | | | | | | |
| `composition/fr-0N-*.test.ts` | | | | O (02) | O (03) | O (04) | |
| `application/shared/parse-input.ts` | | O | | | | | |
| `application/task/create-task.ts` (+test) | | O | | | | | |
| `application/task/task-repository.ts` | | | | O | | | |
| `application/task/complete-task.ts` | | | | O | | | |
| `application/task/list-tasks-by-priority.ts` | | | | | O | | |
| `application/task/get-overdue-tasks.ts` | | | | | | O | |
| `infrastructure/persistence/*` (contract, in-memory) | | | | O | | | |
| `presentation/shared/errors.ts` | | O | | | | | |
| `presentation/task/http/query.ts` | | O | | | A | A | |
| `presentation/task/http/responses.ts` | | O | | | | | |
| `presentation/task/http/complete.ts` | | | | O | | | |
| `presentation/task/actions.ts` | | | | O | | | |
| `presentation/task/queries.ts` | | | | | A | A | |
| `presentation/task/components/*` (split) | | | O | | | | |
| `components/task-row.tsx` | | | O | O¹ | | | |
| `components/views.ts` | | | O | | A | A | |
| `components/views/priority-view.tsx` | | | | | O | | |
| `components/views/overdue-view.tsx` | | | | | | O | |
| `app/page.tsx` | | | O | | | | |
| `app/api/tasks/route.ts` | | O | | | | | |
| `app/api/tasks/[title]/route.ts` | | | | O | | | |
| `e2e/tasks.spec.ts` → `fr-01-create`, `api-conventions` | | O | | | | | A² |
| `e2e/entry-points.spec.ts` | | | O | | | | A² |
| `e2e/fr-0N-*.spec.ts` | | | | O | O | O | A² |
| `e2e/journeys.spec.ts` | | | | | | | O |
| `README.md` | | O | | | | | |
| `ARCHITECTURE.md`, `openapi.yaml` | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync | doc-sync |

¹ Different waves: PR-00c creates `task-row.tsx`, and PR-01 adds the button to it later.
² Tag changes only (`@new` → `@regression`).

## 6. Coverage

| Requirement or matrix row (TECH-SPEC §10.3) | Slice |
|---|---|
| FR-01 behaviour | Delivered (step 1); PR-00b regression |
| FR-01 / NFR-02 unknown field; bare response | PR-00b |
| FR-02, every row | PR-01 |
| FR-03 filter, ordering, invalid priority, copy, API and UI happy path | PR-02 |
| FR-03 / TD-06 unsupported combinations | PR-00b |
| FR-03 COMPLETE excluded (e2e) | PR-04 (wired-test coverage in PR-02) |
| FR-04 boundary, severity, tie-breaks | PR-00a (pure rules) + PR-03 (applied) |
| FR-04 exclusions, fixed clock, copy, API and UI | PR-03 |
| FR-04 completing removes it from the view | PR-04 |
| NFR-01 lint enforcement | PR-00a |
| NFR-02 malformed JSON | PR-00b |
| Entry points / TD-11 hydration | PR-00c |
| D-01 to D-10 | Provisional ones (D-01, D-10) are pinned by tests in PR-00a, PR-01 and PR-03 |
| D-11 REST/OpenAPI conventions | Delivered for `POST` (JSON body); PR-00b (TD-07 response and error format), PR-01 (PATCH with a body) |

## 7. Multi-agent execution

- **Agents per wave:** Wave 0 has 3, Wave 1 has 3, Wave 2 has 1. That's 7 `slice-builder` runs in total, plus the orchestrator.
- **Brief per agent:** "Implement PR-XX from `docs/roadmap/DELIVERY-ROADMAP.md`. Defaults for undecided gates: …". The agent file holds everything else.
- **Isolation:** each slice in its own git worktree and branch (`slice/pr-XX`), cut from `main` after the previous wave's doc-sync.
  - Run `pnpm install --frozen-lockfile` in each new worktree.
  - Each slice runs e2e on its own port via `E2E_PORT`. Every run builds and starts its own server and never reuses one already on the port: a run on a busy port fails with "already used" instead of testing another checkout's code.
  - Each port below has matching allow rules in `.claude/settings.json` (`E2E_PORT=<port> pnpm test:e2e` and `… pnpm exec playwright test`), so slice agents run e2e without a prompt. Add both rules when you add a port.

    | Slice | PR-00a | PR-00b | PR-00c | PR-01 | PR-02 | PR-03 | PR-04 | Orchestrator on `main` |
    |---|---|---|---|---|---|---|---|---|
    | `E2E_PORT` | 3110 | 3111 | 3112 | 3101 | 3102 | 3103 | 3104 | 3100 (default) |
- **Merge order within a wave:** any order, because ownership is disjoint. Resolve conflicts on append-only entries and their imports by keeping both sides.
- **Between waves**, the orchestrator:
  1. merges;
  2. runs `pnpm check` and `pnpm test:e2e` on `main`;
  3. reviews each diff against its card's **Owns** list. Any file outside the list is a finding, even if the tests pass.
  4. runs doc-sync and `drift-check`.
- **Stop conditions:** a slice reports BLOCKED; an undecided gate whose default is "re-plan" (OQ-02 for PR-03); or a drift-check finding of type Missed or Strayed.

## Changelog

- **v0.1 (Dec 4, 2026):** First roadmap, from TECH-SPEC v0.2. Three spec adjustments for parallel safety, now reflected in the spec:
  - FR-03 and FR-04 fixtures build COMPLETE tasks directly;
  - `lifecycle.ts` is created by FR-02, not stubbed;
  - shared docs move to a doc-sync step.
- **v0.1.1 (Dec 4, 2026):** §7: e2e never reuses a server on its port (a busy port fails the run); each port has matching allow rules in `.claude/settings.json`.
- **v0.1.2 (Dec 4, 2026):** From drift-check re-run findings #1 and #2. D-11 is traced (PR-01 card, §6 coverage). An append-only entry may add the import lines it needs, so Wave 1 registrations compile. Header inputs updated to spec v0.2.2 and brief v0.3.
