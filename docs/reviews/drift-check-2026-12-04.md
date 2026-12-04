# Drift check: 2026-12-04
Scope: `main` @ `10280a7` plus the uncommitted working tree as on disk (modified: `docs/ARCHITECTURE.md`, `docs/WORKPLAN.md`, `playwright.config.ts`; untracked: `CLAUDE.md`, `.claude/agents/`, `.claude/skills/`, `.github/`, `docs/specs/`, `docs/roadmap/`, `docs/reviews/`, `docs/templates/`) · Verdict: DRIFT FOUND (3 Missed, 0 Overbuilt, 20 Strayed)

Auditor: independent agent running `.claude/skills/drift-check/SKILL.md`. Read-only apart from this file. No High findings: 7 Med, 16 Low. FR-02 to FR-04 being unbuilt is **not** counted as drift: every gap is scheduled by a roadmap slice (see "Planned, not drift" under Checks run).

## Findings

| # | Type | Severity | Where (file:line ↔ file:line) | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Strayed | Med | `docs/specs/TECH-SPEC.md:171` ↔ `docs/roadmap/DELIVERY-ROADMAP.md:163`, `:286` | Spec §5 puts the PATCH body schema in `presentation/task/http/schemas.ts`. The roadmap has PR-01 own `presentation/task/http/complete.ts` for the same thing. No slice owns `schemas.ts`. An implementer working from §5 would create a file outside its Owns list, which is a stop condition. | Change §5 to `http/complete.ts` (or rename it in the roadmap card and §5 matrix). Use one name in both docs. |
| 2 | Strayed | Med | `eslint.config.mjs:44-67` ↔ `docs/ARCHITECTURE.md:48`, `:51` | The ARCHITECTURE layer table says `composition/` must not import presentation or app, and that it has no Next imports. It also says lint fails "any import that crosses a boundary". `eslint.config.mjs` has no `boundary()` block for `src/composition/**`, so none of that is enforced. This matters more now that TD-10 puts wired tests in `composition/`. | Add `boundary(["src/composition/**"], ["presentation", "app"], FRAMEWORKS, …)`. This belongs in PR-00a, which owns `eslint.config.mjs`. |
| 3 | Strayed | Med | `docs/templates/pr-slice.md:24`, `.github/pull_request_template.md:13` ↔ `docs/roadmap/DELIVERY-ROADMAP.md:254-261`, `CLAUDE.md:75`, `:96`, `docs/ARCHITECTURE.md:5-6` | The slice template tells each PR to update "ADR rows…, the directory map, `openapi.yaml`". The PR template says "TDs signed off in this PR (ADR rows added)". The roadmap, CLAUDE.md and ARCHITECTURE all say parallel slices must not edit shared docs; only the orchestrator's doc-sync step does. A re-run of `pr-roadmap` (which fills cards from this template) would bring the conflict back. | Template line: "Doc changes needed (for doc-sync): …; owned docs only (e.g. README if owned)". PR template: "TDs signed off (ADR rows to add at doc-sync)". |
| 4 | Missed | Med | `src/domain/task/task.test.ts:5`, `src/infrastructure/persistence/task-repository.contract.ts:15`, `src/application/task/create-task.test.ts:8`, `e2e/tasks.spec.ts:15`, `:29`, `:46` ↔ `docs/specs/TECH-SPEC.md:361`, `:25`, `CLAUDE.md:83-84`, `docs/roadmap/DELIVERY-ROADMAP.md:108`, `:115` | FR-01 is marked delivered, and spec §1 says its tests "✅ Exist". But no test carries an ID tag in the agreed format, and both of the skill's tag greps return **zero** matches across the repo. Vitest `describe` titles don't start with IDs. The e2e tests put IDs in the title only, with no `tag:`, and the API test at `:46` has no ID at all. PR-00b re-tags the e2e tests, but no slice re-tags the Vitest suites. `task.test.ts` has no owner, and the contract `describe` belongs to PR-01, which isn't asked to tag it. | Add tagging to PR-00b (`create-task.test.ts`) and PR-01 (contract `describe`/`it` titles). Assign `domain/task/task.test.ts` to PR-00a for tag-only edits, e.g. `describe("FR-01 / D-07: createTask", …)`, `describe("D-01 / OQ-01: toTaskKey", …)`. |
| 5 | Strayed | Med | `docs/specs/TECH-SPEC.md:238`, `:221-226` ↔ `docs/product/BRIEF.md:86-91` | TD-05 is driven by "Your REST requirement", and §8 makes resource-oriented REST plus OpenAPI 3.1 a convention. The brief only says "An HTTP API, for scripts, tools and agents". A constraint that shapes TD-05 and TD-07, and causes R-2 and OQ-05, isn't in the requirements layer. | Product owner: record the constraint in the brief (an Entry points bullet or a new `D-11`), then cite that ID in §8 and TD-05. |
| 6 | Strayed | Med | `docs/specs/TECH-SPEC.md:57`, `docs/roadmap/DELIVERY-ROADMAP.md:44`, `CLAUDE.md:68`, `docs/WORKPLAN.md:10` ↔ `docs/product/BRIEF.md:119-134`, `docs/ARCHITECTURE.md:218` | OQ-05 (titles `.`/`..`) has a gate and a default in the roadmap and is referenced in four docs. It doesn't exist in the brief, which ARCHITECTURE names as the home of product open questions ("OQ-01 to OQ-04"). The prior CLAUDE.md stress test (#5) flagged this and only worked around it in CLAUDE.md. | Product owner: add OQ-05 to BRIEF §Open questions with its current default ("accepted limitation"). Update ARCHITECTURE.md:218 to "OQ-01 to OQ-05" at the next doc-sync. |
| 7 | Strayed | Med | `docs/ARCHITECTURE.md:4` ↔ `docs/ARCHITECTURE.md:56-95`, `CLAUDE.md:21`, `docs/roadmap/DELIVERY-ROADMAP.md:254-258` | The header says ARCHITECTURE "describes the target". The directory map, port description (`insert, list`), components (`TasksPanel`) and request flows all describe the code as built, and doc-sync only updates them after each wave. CLAUDE.md:21 says to stop when two docs disagree on what to build. So Wave 0 and 1 agents will see ARCHITECTURE disagreeing with the roadmap (TasksPanel removed, `update` added) and may stop on a false conflict. | Reword the header: "Describes the system as built plus signed-off ADRs. The target for in-flight work is TECH-SPEC plus the roadmap. Doc-sync brings this file up to date after each wave." |
| 8 | Strayed | Low | `docs/ARCHITECTURE.md:45` ↔ `eslint.config.mjs:12`, `:47` | ARCHITECTURE says `domain/` must not import "any npm package". Lint only bans `next`, `react`, `react-dom`, `server-only` and `zod`, so any other package passes. | Either add a domain-only `patterns` rule that bans bare specifiers (allow only `@/domain/**` and relative paths), or soften the doc to "enforced for frameworks and zod". |
| 9 | Strayed | Low | `docs/specs/TECH-SPEC.md:3` ↔ `docs/specs/TECH-SPEC.md:456`, `docs/WORKPLAN.md:11`, `docs/roadmap/DELIVERY-ROADMAP.md:3` | The spec header says "Draft v0.2", but its changelog's latest entry is v0.2.1. WORKPLAN and the roadmap both say v0.2. | Bump the header to v0.2.1 and update the WORKPLAN status. |
| 10 | Strayed | Low | `docs/ARCHITECTURE.md:70`, `src/composition/container.ts:12-13` ↔ `docs/roadmap/DELIVERY-ROADMAP.md:72` | ARCHITECTURE and the container comment say `systemClock` is wired "when FR-04 lands". PR-00a (Wave 0) wires it via `buildContainer({ tasks, clock })`. | At doc-sync after Wave 0, update the directory map. PR-00a updates the comment in `container.ts`, which it owns. |
| 11 | Strayed | Low | `docs/ARCHITECTURE.md:34` ↔ `docs/ARCHITECTURE.md:213` (ADR-011) | The layer diagram lists an infrastructure "id generation" adapter. None exists, and ADR-011 rules out surrogate ids. | Drop "id generation" from the diagram. |
| 12 | Strayed | Low | `docs/ARCHITECTURE.md:155-162` ↔ `docs/specs/TECH-SPEC.md:357-374`, `CLAUDE.md:79` | The testing strategy still says "The upcoming spec will define" the regression suites, and its level table has no wired-use-case level in `composition/`. The spec now defines both (§10.1, TD-10 default), and CLAUDE.md already tells agents to write them. | At doc-sync after Wave 0, add the wired-use-case level and replace "upcoming spec" with a link to TECH-SPEC §10, marked "default, pending sign-off". |
| 13 | Strayed | Low | `src/application/task/task-repository.ts:16` ↔ `docs/specs/TECH-SPEC.md:107-112` | The port comment says FR-02 "will add lookup + update". TD-03 (the default) adds a single atomic `update(title, change)` and no separate lookup. | PR-01, which owns the file, rewrites the comment when it changes the port. |
| 14 | Strayed | Low | `docs/WORKPLAN.md:24` ↔ `docs/product/BRIEF.md:104-117`, `docs/ARCHITECTURE.md:10` | WORKPLAN says decisions go in the ARCHITECTURE ADR log, "not scattered across docs". Product decisions (D-##) correctly live in the brief, and TDs in the spec until sign-off. | Reword: "Technical decisions become ADR rows once signed off; product decisions (D-##) live in the brief." |
| 15 | Strayed | Low | `docs/specs/TECH-SPEC.md:54` ↔ `docs/product/BRIEF.md:121-134`, `docs/templates/product-brief.md:31` | The spec says OQ owners are "in the brief". No brief OQ names who decides, although the brief template asks for it. Only WORKPLAN:11 gives a forum ("build day with the peer engineers"). All OQs have defaults, so this isn't a gate failure. | Add "Decides: product owner + peer engineers, build day" to each OQ (OQ-01 to OQ-05). |
| 16 | Missed | Low | `docs/specs/TECH-SPEC.md:333-335` ↔ `docs/specs/TECH-SPEC.md:376-404`, `docs/roadmap/DELIVERY-ROADMAP.md:143` | The §9.1 invalid-URL rules have no row in the §10.3 matrix. PR-00c's "unknown `view` falls back" test isn't from the matrix, which breaks the `pr-roadmap` rule that slice tests come from it. "`view=priority` with an invalid priority shows the selector plus the D-05 message" has no test in any slice. | Add matrix rows for both §9.1 rules (Entry points / TD-09 / D-05). Give the second rule to PR-02, which registers the priority view. |
| 17 | Missed | Low | `docs/product/BRIEF.md:112` ↔ `src/application/task/create-task.test.ts:24-26`, `docs/roadmap/DELIVERY-ROADMAP.md:203-204` | D-05 requires the error message to list HIGH, MEDIUM and LOW. The create input test only asserts that a `ValidationError` is thrown. The matrix row "FR-03 / D-05 … input + e2e API" has an input level, but PR-02's test list only has the e2e check. The message is in the code (`create-task.ts:14`) but no test pins it. | PR-00b: assert `errors.priority` names all three values. PR-02: add the input/wired-level D-05 check. |
| 18 | Strayed | Low | `.github/pull_request_template.md:20` ↔ `CLAUDE.md:93`, `.claude/agents/slice-builder.md:26-28` | The PR checklist requires "`pnpm test:e2e` passes" with no port. The definition of done is the slice's e2e files on its `E2E_PORT`, plus the full suite only if shared UI or API code was touched. | Copy the DoD wording, including `E2E_PORT=<port>`. |
| 19 | Strayed | Low | `docs/roadmap/DELIVERY-ROADMAP.md:117` ↔ `docs/specs/TECH-SPEC.md:393`, `docs/roadmap/DELIVERY-ROADMAP.md:315` | PR-00b tags the unsupported-query-combination test `@NFR-02` only. The matrix row is "FR-03 / TD-06", and the roadmap's own coverage table maps it to FR-03, so a tag grep for FR-03 misses it. | Tag it `@FR-03 @NFR-02`. |
| 20 | Strayed | Low | `docs/specs/openapi.yaml:54-58` ↔ `docs/specs/openapi.yaml:89`, `docs/specs/TECH-SPEC.md:305` | TD-12 (no media-type check) covers POST and PATCH, but `openapi.yaml` only states it on PATCH. POST declares `application/json` with no note. | Add the TD-12 sentence to the POST operation's description. |
| 21 | Strayed | Low | `README.md:23` ↔ `playwright.config.ts:11` | The README says e2e "serves on :3100". The config now reads `E2E_PORT` and only defaults to 3100. | PR-00b, which owns README, adds "(override with `E2E_PORT`)". |
| 22 | Strayed | Low | `CLAUDE.md:51` ↔ `src/composition/container.ts:40`, `docs/ARCHITECTURE.md:146` | CLAUDE.md says "keep no state in module scope". `container.ts` keeps a module-scope `let container` memo of stateless use cases, which ARCHITECTURE describes as intended (per-bundle rebuild). Read literally, an agent might "fix" it. | Reword: "keep no **data** in module scope; per-bundle caches of stateless use cases are fine". |
| 23 | Strayed | Low | `docs/specs/TECH-SPEC.md:415-428` ↔ `docs/roadmap/DELIVERY-ROADMAP.md:263-302` | The §11 change-surface table leaves out files the roadmap creates: `http/responses.ts`, `http/complete.ts`, `composition/lint-rules.test.ts`, `components/views.ts`, `e2e/api-conventions.spec.ts`, `e2e/entry-points.spec.ts`, `e2e/journeys.spec.ts`. CLAUDE.md:75 makes the roadmap the only ownership source, which limits the impact. | Add a note to §11 that the roadmap §5 matrix supersedes the table, or complete the table. |

## Traceability chain

Tag column: "title-only" means the ID appears in a test or `describe`/`it` name but not in the agreed format (`tag: [...]` in Playwright, or a `describe` title that starts with the ID in Vitest). Finding #4 covers this.

| ID | Brief | Spec § | Matrix | Roadmap | Code | Tagged test | Status |
|---|---|---|---|---|---|---|---|
| FR-01 Create | :38-44 | §4 | "FR-01 all criteria", unknown-field row | Delivered (step 1); deltas in PR-00b | ✅ `create-task.ts`, `task.ts`, in-memory repo, `POST /api/tasks`, `createTaskAction` | Title-only (`e2e/tasks.spec.ts:15`, `:29`; contract `it` :34); none in agreed format | Delivered, tagging gap (#4) |
| FR-02 Complete | :46-52 | §3.2, §5, §8.1 | 8 rows | PR-01 | ❌ planned | – | Planned |
| FR-03 List by priority | :54-61 | §3.1, §3.3, §6, §8.2 | 7 rows | PR-02, PR-00b (TD-06), PR-04 (COMPLETE e2e) | ❌ planned | – | Planned (#16, #17, #19) |
| FR-04 Overdue | :63-73 | §3.1, §3.4, §7 | 8 rows | PR-00a (rules), PR-03, PR-04 | ❌ planned | – | Planned; e2e gated by OQ-02 (R-1) |
| NFR-01 Injectable time | :81 | §3.4, TD-08 | FR-04 / NFR-01 | PR-00a (lint), PR-03 | Partial: `Clock` port + `systemClock` exist, unwired; no clock reads in core (grep clean) | – | Planned |
| NFR-02 Validation | :82 | §4, §5, §8.4 | 5 rows | PR-00b, PR-01 | Partial: duplicate 409, blank title, malformed JSON already 400 | Title-only (`e2e/tasks.spec.ts:29`; contract `it` :34) | Partial delivered, tagging gap (#4) |
| NFR-03 Encapsulation | :83 | §3.5 | FR-03 / FR-04 copy rows | PR-02, PR-03 | Partial: repository `structuredClone`; `toTaskView` fresh objects | Title-only (contract `it` :41) | Partial delivered; use-case level planned |
| NFR-04 Logical rigour | :84 | §3.1, §7, TD-01 | FR-04 / NFR-04 | PR-00a, PR-03 | ❌ (comment `task.ts:8` still says "sort by index", TD-01 fix in PR-00a) | – | Planned |
| D-01 Title rules | :108 | §3.1 TD-02, §8.1 | FR-02 / D-01 | Delivered (create); lookup PR-01 | ✅ `toTaskKey` trim + lowercase, stored trimmed | Title-only (`task.test.ts:31` says OQ-01; e2e :59 comment) | Delivered for create; provisional |
| D-02 Already complete | :109 | §3.1, §5 | FR-02 / D-02 | PR-01 | ❌ planned | – | Planned |
| D-03 Strictly before | :110 | §3.1, §7 | FR-04 / D-03 | PR-00a | ❌ planned | – | Planned |
| D-04 Priority-list order | :111 | §3.1, §6 | FR-03 / D-04 | PR-00a, PR-02 | ❌ planned | – | Planned |
| D-05 Invalid priority | :112 | §4, §6 | FR-03 / D-05 | Delivered (create); PR-02 | ✅ `create-task.ts:14` exact enum + message | `create-task.test.ts:8` describe contains D-05 (not leading); message not asserted | Delivered, test gap (#17) |
| D-06 Due-date format | :113 | §4 | FR-01 all criteria | Delivered | ✅ `z.iso.datetime({ offset: true })` | `create-task.test.ts:8` describe contains D-06 (not leading) | Delivered |
| D-07 Initial status | :114 | §4 | FR-01 all criteria | Delivered | ✅ `task.ts:43` | Untagged (`task.test.ts:6`; e2e asserts PENDING under "FR-01:") | Delivered, tagging gap (#4) |
| D-08 Clean errors | :115 | §8.3 TD-07 | NFR-02 / TD-07 | PR-00b | Partial: typed errors + 400/404/409/500 mapping; custom envelope until TD-07 | Untagged (`e2e/tasks.spec.ts:46`) | Partial, planned |
| D-09 Request context | :116 | §5-§7, ARCH auth seam | n/a | n/a | ✅ `_ctx` on every use case; `getRequestContext()` | n/a | Delivered |
| D-10 Overdue tie-break | :117 | §3.1, §7 | FR-04 tie-break row | PR-00a, PR-03 | ❌ planned | – | Planned; provisional |
| Entry points | :86-91 | §8, §9 (TD-09, TD-11) | TD-11 row | PR-00b, PR-00c | ✅ UI + `GET`/`POST /api/tasks`; TD-11 defect present (`tasks-panel.tsx:148`) | Untagged | Partial, planned (#16) |

Backward trace: every code module (`create-task`, `list-tasks` (list-all supports Entry points; spec §8 row), `ports`, `request-context` (D-09), `system-clock` (NFR-01), `task-view` (ADR-012), `errors` (D-08, ADR-008), route, action, query, components), every spec section and every roadmap slice traces to an FR, NFR, D, TD, Entry point or ADR. Nothing touches the brief's Out-of-scope list: PATCH rejects any field other than `status` and any value other than `COMPLETE`; the identity-change guard in TD-03 enforces "no rename"; auth only appears as a playbook (ADR-004). **No Overbuilt findings.**

## Gates

| TD/OQ | State | Gates |
|---|---|---|
| TD-01 Severity representation | deferred+default (B, `PRIORITY_RANK`) | PR-00a |
| TD-02 Title tie-break | deferred+default (C, code-unit on `toTaskKey`) | PR-00a |
| TD-03 Atomic update | deferred+default (B, `update(title, change)`) | PR-01 |
| TD-04 Query location | deferred+default (A, in use cases) | PR-02, PR-03 |
| TD-05 Resource identity | deferred+default (B, `PATCH /api/tasks/{title}`) | PR-01 |
| TD-06 Query parameters | deferred+default (C, exact combinations) | PR-00b |
| TD-07 Response/error format | deferred+default (C, Problem Details) | PR-00b |
| TD-08 Clock lint | deferred+default (B, `no-restricted-syntax`) | PR-00a |
| TD-09 UI view selection | deferred+default (A, search params) | PR-00c |
| TD-10 Use-case test data | deferred+default (C, wired tests in `composition/`) | PR-00a |
| TD-11 Local dates | deferred+default (B, inline script) | PR-00c |
| TD-12 Media types | deferred+default (A, no check) | PR-00b |
| OQ-01 Title normalisation | deferred+default (provisional D-01) | None directly; PR-00a pinned ordering test changes with it |
| OQ-02 Past due dates | deferred+default (allowed) | PR-03 e2e; "reject" means re-plan PR-03 (stop condition) |
| OQ-03 Overdue tie-break | deferred+default (title A-Z, D-10) | PR-03 |
| OQ-04 Title max length | deferred+default (no limit; 431 documented) | PR-01 |
| OQ-05 `.`/`..` titles (proposed) | deferred+default (accepted limitation), **not registered in the brief** (#6) | PR-01 |

No gate is unowned in the sense of lacking a default. Every TD and OQ has a default in roadmap §2. No individual decider is named (#15).

## Checks run

- `pnpm check`: **pass**. ESLint clean; `next typegen` + `tsc --noEmit` clean; Vitest 3 files, 19 tests passed.
- e2e not run, as the skill instructs (it builds the app). `test-results/.last-run.json` from an earlier run says `passed`. This audit did not verify it.
- Skill greps: the ID inventory finds only FR-01 to FR-04, NFR-01 to NFR-04, D-01 to D-10, OQ-01 to OQ-05, TD-01 to TD-12, ADR-001 to ADR-012, PR-00a/b/c and PR-01 to PR-04, R-1 to R-6. There are no orphan or out-of-range IDs. **Both tag greps return zero matches** (#4).
- Doc vs code, verified by opening the files:
  - The directory map matches `src/`, apart from #10 and #11.
  - The error table matches `presentation/shared/errors.ts` (400/404/409/500, codes).
  - ADR-008 (`globalThis` data plus `Symbol.for` brands), ADR-011 (no surrogate id; Map keyed by `toTaskKey`) and ADR-012 (ISO UTC in `TaskView`) hold.
  - Zod is imported only in `application/` (ADR-006).
  - README scripts match `package.json` (`lint:fix` and `test:watch` exist but aren't listed, which is harmless).
- Provisional behaviour in code matches the brief:
  - D-01: trim and lowercase; stored as entered after trimming.
  - OQ-02: past due dates accepted.
  - OQ-04: no length limit.
  - D-05: exact uppercase.
  - D-06: offset required; date-only rejected.
  - D-07: PENDING.
- Outside claims in the docs, checked against the bundled Next.js docs:
  - `refresh()` is Server-Action-only (`refresh.md:13`).
  - `app/guides/preventing-flash-before-hydration.md` exists (TD-11).
  - The `%2F` evidence comes only from `route-go.md` (TD-05, as stated).
  - `generate-agent-files.js` exists (AGENTS.md).
- Every agent, skill, template and file that the docs name exists.
- **Planned, not drift.** Each of these code-vs-contract gaps is scheduled by a roadmap slice:
  - `POST` returns `{ data }`, not a bare Task (PR-00b).
  - Errors use the custom envelope, not Problem Details (PR-00b).
  - Unknown fields are accepted (`z.object`) (PR-00b).
  - `GET` ignores query parameters (PR-00b dispatch, then PR-02 and PR-03).
  - No `PATCH /api/tasks/{title}` (PR-01).
  - No `ordering.ts`, `lifecycle.ts`, TD-08 lint rule or exported `buildContainer` (PR-00a, PR-01).
  - `TasksPanel` still exists, with the `toLocaleString` hydration defect (PR-00c).
  - README API table shows the shipped shape (PR-00b).
  - "Sort by index" comment (PR-00a).

---

## Dispositions (added after the audit, same day)

The author fixed the findings in the working tree; then `pnpm check` (20 tests) and `pnpm test:e2e` (3 tests) passed.

| # | Disposition |
|---|---|
| 1 | **Fixed:** the spec now says `http/complete.ts`, matching the roadmap |
| 2 | **Fixed:** added a lint boundary for `src/composition/**` (no presentation or app imports), verified with a planted violation |
| 3 | **Fixed:** the PR-slice template and PR template now route shared docs to doc-sync |
| 4 | **Fixed:** existing FR-01 tests carry IDs in the agreed format (Vitest `describe("FR-01 …")`, Playwright `tag: [...]`); both drift-check greps match; `--grep @regression` works |
| 5 | **Fixed:** the product owner's REST/OpenAPI requirement is recorded as **D-11** in BRIEF v0.3 (the product owner's own words, Dec 4) |
| 6 | **Fixed:** **OQ-05** registered in the brief (open, not answered); ARCHITECTURE now says OQ-01 to OQ-05 |
| 7 | **Fixed:** ARCHITECTURE header reworded: the body is as-built plus rules; the target is in spec and roadmap |
| 8 | **Fixed:** lint now enforces it with a regex rule allowing only relative and `@/domain/` imports (plus `vitest` for domain tests), verified with a planted `node:util` import |
| 9 | **Fixed:** spec header is v0.2.1 |
| 10 | **Fixed:** ARCHITECTURE says "not wired yet; PR-00a wires it" (accurate as-built) |
| 11 | **Fixed:** "id generation" removed from the diagram |
| 12 | **Fixed:** testing strategy points to TECH-SPEC §10; wired-use-case level added (marked planned) |
| 13 | **Fixed:** port comment now names the single atomic `update` (TD-03) |
| 14 | **Fixed:** WORKPLAN separates product `D-##` (brief) from technical `TD-##` and ADRs |
| 15 | **Fixed:** the brief names who decides open questions (product owner with peer engineers, build day) |
| 16 | **Fixed:** matrix rows added for the §9.1 invalid-URL rules; the invalid-priority view test is assigned to PR-02 |
| 17 | **Fixed:** an input-level assertion of the D-05 message was added now (20th unit test); PR-02's e2e test names the values |
| 18 | **Fixed:** PR template uses the slice's `E2E_PORT` |
| 19 | **Fixed:** the PR-00b TD-06 test is tagged `@FR-03 @NFR-02` |
| 20 | **Fixed:** TD-12 note added to POST in openapi |
| 21 | **Fixed:** README notes the `E2E_PORT` override |
| 22 | **Fixed:** CLAUDE.md says "no data in module scope; the wiring memo is fine" |
| 23 | **Fixed:** spec §11 states that roadmap §5 is the authority on ownership |

**Result:** 23 of 23 fixed or recorded. Nothing was deferred. No product decision was taken: D-11 records a requirement the product owner stated, and OQ-05 is registered, not answered.
