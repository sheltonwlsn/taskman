# Drift check: 2026-12-04 (r4, Wave 0b and Wave 1 doc-sync)

Scope: branch `docs/wave1-sync` @ `75ba834` (Waves 0, 0b and 1 merged on `main` @ `2ae779f`: PR-00a/b/c, PR-00d, PR-01, PR-02, PR-03, PR-05; this branch adds the Wave 1 doc-sync). The working tree is clean apart from the untracked `.claude/worktrees/`. · **Verdict: DRIFT FOUND (1 Missed, 0 Overbuilt, 12 Strayed)**

Read-only audit following `.claude/skills/drift-check/SKILL.md`. There are no High or Med findings: all 13 are Low.

- **Not counted:** Wave 2 doesn't exist yet. PR-04 (`e2e/journeys.spec.ts`, re-tagging `@new` to `@regression`) and PR-06 (`presentation/tag/actions.ts`, `queries.ts`, `components/*`, `views/by-tag-view.tsx`, the row tag control, `e2e/fr-05-08-tags-ui.spec.ts`) are scheduled by the roadmap. Every missing path in the docs is one of their "(new)" files.
- **Recorded, not drift:** `.claude/settings.json` has no e2e allow rules for ports 3113 (PR-00d), 3105 (PR-05) or 3106 (PR-06). Roadmap §7 (`DELIVERY-ROADMAP.md:459`) gives this to the product owner. Ports 3100 to 3104 and 3110 to 3112 have both rules (`settings.json:23-38`). Only 3106 (PR-06) is still needed.
- **Earlier report today:** `drift-check-2026-12-04-r3.md`. Its 13 findings were re-verified one by one (see Dispositions). 11 are fixed, #6 is partly fixed and still open (#5 below), and #2 was fixed but has gone stale again (#12 below).
- **Known items from the slice reports:** all four are confirmed and classified: (a) #1, (b) #2, (c) #3, (d) #4.
- **Stop rule:** roadmap §7 (`:467`) stops delivery on any Missed or Strayed finding, so these must be fixed or logged before Wave 2 starts (§4 step 5).


## Dispositions (orchestrator, same branch)

| r4 # | Disposition |
|---|---|
| 1 | **Logged for the cleanup PR** (code: the `TASK_QUERIES` comment in `http/query.ts`). |
| 2 | **Fixed in the plan.** Added to the PR-06 card, which owns `task-list.tsx`. |
| 3 | **Logged for the cleanup PR** (code: share one D-05 priority schema or message). |
| 4 | **Partly fixed.** TECH-SPEC §10.3 has a planned row for the store-upgrade test; the test itself goes in the cleanup PR. |
| 5 | **Logged for the cleanup PR** (code: `task.test.ts` class-identity assertions; carries r3 #6). |
| 6 | **Fixed.** TECH-SPEC §14.5 and openapi: a non-blank unmatched id is `404`, a blank one is `400`. The code is unchanged. |
| 7 | **Logged for the cleanup PR** (code: move the `POST /api/tasks` body into `presentation/task/http/`). |
| 8 | **Fixed.** ARCHITECTURE has flows for `GET` and `POST /api/tags` and the tag GETs' `400`; the testing table covers TD-14 and the tag contract; the database playbook covers `TagRepository`; Known limitations lists OQ-05. |
| 9 | **Fixed.** The README API table lists the missing `400` responses. |
| 10 | **Fixed.** Roadmap §2 (OQ-02, OQ-09), TECH-SPEC R-1 and the CLAUDE.md example now describe rework of shipped code. |
| 11 | **Fixed.** The roadmap header cites spec v0.3.3, the Wave 0b and Wave 1 boxes say merged, and §7 counts 2 remaining runs. |
| 12 | **Fixed.** WORKPLAN steps 2, 4 and 5 are current, including r4. |
| 13 | **Fixed in the plan.** Added to the PR-04 card (re-tag the test `@FR-08 @OQ-07`; tag the D-15 journey `@D-16`). |

**Stop rule (roadmap §7):** no finding is left unaddressed. The five code items (#1, #3, #4, #5, #7) touch files no Wave 2 slice owns, so a small cleanup PR can run in parallel with Wave 2.

## Dispositions (r3 #1 to #13)

| r3 # | Disposition | Evidence |
|---|---|---|
| 1 | **Fixed** | The roadmap §7 brief template asks the slice to push and run `gh pr create` (`DELIVERY-ROADMAP.md:455`). CLAUDE.md (`:101`) and `slice-builder` (`:30`) say "unless your brief asks", and to stop and report if the step is denied. |
| 2 | **Fixed, then stale again**, r4 #12 | The header line (`WORKPLAN.md:3`) is current. The step 2, 4 and 5 cells lag the new versions. |
| 3 | **Fixed** | OQ-05 is cited as a brief question at `TECH-SPEC.md:67`, `:262` and `:483`. |
| 4 | **Fixed** | `TECH-SPEC.md:373`: "E2E tests for shipped behaviour are tagged `@regression`"; "Vitest tests carry requirement IDs only". |
| 5 | **Fixed** | `CLAUDE.md:86`: "this overrides AGENTS.md's own advice to commit it". |
| 6 | **Partly fixed; still open**, r4 #5 | PR-01 switched the task contract to the guards (`task-repository.contract.ts:3`, `:50`, `:111`). The PR-00d tag contract and every Wave 1 test use guards or `code`. `task.test.ts:13` and `:19` still use `toThrow(ValidationError)`. |
| 7 | **Fixed** | `CLAUDE.md:68` lists "no UI or API features beyond the thin entry points" and "concurrent access". |
| 8 | **Fixed** | `claude-md-stress-test-2026-12-04.md:16` has a note that the rule numbers refer to the pre-merge draft. |
| 9 | **Fixed** | The stale "Sort by index" sentence is gone from CLAUDE.md. |
| 10 | **Fixed** | Past tense at `TECH-SPEC.md:169` and `:357`. §11 is marked "Delivered in Wave 0" (`:448`). The table says "one entry plus its imports" (`:463`). |
| 11 | **Fixed** | `CLAUDE.md:43`: "`presentation/<feature>/http/` (`task/http/`, `tag/http/`)". |
| 12 | **Fixed** | `TECH-SPEC.md:624`: the view component renders the picker, and the shared selector only gains a link. It matches the PR-06 card (`DELIVERY-ROADMAP.md:345`, `by-tag-view.tsx`). |
| 13 | **Fixed** | `DELIVERY-ROADMAP.md:68`: if OQ-09 is decided "show", re-plan PR-05 and PR-06 first. (Now partly stale, because PR-05 has merged: see r4 #10.) |

## Findings

| # | Type | Severity | Where | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Strayed | Low | `src/presentation/task/http/query.ts:41-44` ↔ `:45-57` | **Known item (a), confirmed.** The comment above `TASK_QUERIES` says "Each FR slice appends one entry (FR-03, FR-04); until then only `{}` … is supported". The table now has all three combinations: `{}`, FR-03 and FR-04. | Reword it to describe the table as it is ("The dispatch table: one entry per supported combination (TD-06)"). No Wave 2 slice owns `query.ts`, so do it in a cleanup PR or the next doc-sync. |
| 2 | Strayed | Low | `src/presentation/task/components/task-list.tsx:16-17` ↔ `views/overdue-view.tsx:9-12`, `views/priority-view.tsx:46`; `TECH-SPEC.md:345-346`, `:624` | **Known item (b), confirmed.** `TaskList` is shared by every view and always shows "No tasks yet." when it has no rows. An empty overdue view, or a priority with no PENDING tasks, therefore says the store is empty when it holds tasks. No doc specifies empty-state text, so nothing contradicts a requirement, but the copy misreports a filtered result. The PR-06 tag view, which reuses `TaskList`, would inherit it. `e2e/fr-03-list-by-priority.spec.ts:99` asserts this exact text is absent. | PR-06 owns `task-list.tsx` in Wave 2 (§5, O¹). Add to its card: neutral copy ("No tasks to show."), or an `emptyText` prop that defaults to it. Keep the `fr-03` assertion meaningful (assert the new text, or no list). |
| 3 | Strayed | Low | `src/application/task/create-task.ts:15` ↔ `src/application/task/list-tasks-by-priority.ts:13`; `ARCHITECTURE.md:17` | **Known item (c), confirmed.** The D-05 message "Priority must be one of HIGH, MEDIUM, LOW." is written twice, so the create and list-by-priority messages can drift apart. ARCHITECTURE's goal is that business rules live in one place. `query.ts:47-52` already reuses `listTasksByPriorityInput.shape`, so the HTTP query path has only one source. The duplicate is between the two use cases. | Export one priority schema (or message) and use it in both: for example, `listTasksByPriorityInput` reuses `createTaskInput.shape.priority`, or a shared `priorityInput` in `application/task/`. Neither file is owned in Wave 2, so use a cleanup PR. |
| 4 | Missed | Low | `src/composition/container.ts:41-51`, `:81` ↔ `TECH-SPEC.md:635` (§14.7), `DELIVERY-ROADMAP.md:171` | **Known item (d), confirmed.** The §14.7 rule ("add a missing `tags` member to an existing object") is implemented: `buildRepositories` fills in any missing repository with `??=`, in place. No committed test covers it. `buildContainer` tests bypass `getContainer`, and nothing references `__taskManagerRepos` or `buildRepositories`. §10.3 has no matrix row for it, so no slice was asked to test it. A refactor back to `processWide.__taskManagerRepos ??= { tasks, tags }` would pass every check. | Add a §10.3 row and a small wired test: export `buildRepositories`, or test through `getContainer()` after seeding `globalThis.__taskManagerRepos = { tasks }`, and assert that `tags` is added and the existing tasks are kept. Or record it in §14.7 as accepted untested (it only affects `pnpm dev`). |
| 5 | Strayed | Low | `src/domain/task/task.test.ts:13`, `:19` ↔ `CLAUDE.md:57`, `ARCHITECTURE.md:154` | r3 #6, partly fixed, still open. Two class-identity assertions remain: `toThrow(ValidationError)`. Every other test, including all Wave 0b and Wave 1 tests, uses the `is*` guards or `code`. | Switch them to `toThrow(expect.objectContaining({ code: "VALIDATION_ERROR" }))` or a guard check. No slice owns `task.test.ts`, so use a cleanup PR. |
| 6 | Strayed | Low | `TECH-SPEC.md:595` (§14.5), `openapi.yaml:151-152`, `src/presentation/tag/http/tags.ts:16-17` ↔ `TECH-SPEC.md:578` (§14.4), `src/application/tag/tag-task.ts:19`, `list-tasks-by-tag.ts:17-20` | **New.** §14.5, openapi and the `tags.ts` comment all say that any `tagId` that matches no tag returns `404`, never `400`. §14.4 and the code reject a blank or whitespace-only `tagId` as a `ValidationError`, so `POST`/`GET /api/tags/%20/tasks` returns `400` with `errors.tagId`. The unit tests pin this (`tag-task.test.ts:36`, `list-tasks-by-tag.test.ts:22`). The e2e only checks non-blank unknown ids (`fr-05-08-tags-api.spec.ts:116`). | Docs: write "any non-blank id that matches no tag returns `404`; a blank one is `400` (`errors.tagId`)" in §14.5, openapi and the `tags.ts` comment. Or, if "never 400" is the intent, drop the blank check from the `tagId` schemas. Product owner's call; the spec prefers the doc fix. |
| 7 | Strayed | Low | `src/app/api/tasks/route.ts:20-25` ↔ `CLAUDE.md:43`, `TECH-SPEC.md:330` (§8.5) | **New (since PR-00b; not flagged in r3).** "`app/api/**/route.ts` only delegates" and "route files … stay one-liners that delegate". `POST /api/tasks` does the work in the route file: it calls `getContainer().createTask`, `getRequestContext`, `readJsonBody` and `toTaskView` itself. Every other handler delegates to a `presentation/<feature>/http/` function (`complete.ts`, `tags.ts`, `queryTasks`). The layer rules allow it; only the stated convention is broken. | Move the body into `presentation/task/http/` (for example `createTaskFromHttp`) in a cleanup PR. Or narrow the wording to "delegates to `presentation/` and the container". No Wave 2 slice owns the file. |
| 8 | Strayed | Low | `ARCHITECTURE.md:117-122`, `:190`, `:192`, `:208-212`, `:220-232` ↔ `src/app/api/tags/route.ts`, `lint-rules.test.ts:47`, `tag-repository.contract.ts`, `TECH-SPEC.md:262` | **New.** The doc-sync left some as-built sections partly updated:<br>- **Request flows:** there is no flow for `GET /api/tags` or `POST /api/tags`, and the by-tag `GET` omits its `400` for query parameters;<br>- **Testing table:** the lint-rules row names TD-08 and the framework ban but not TD-14. The contract row describes only the task contract's insert and list, not `update` or the tag contract;<br>- **"Swap in a real database":** this playbook names only `TaskRepository` and its contract, not `TagRepository` and `describeTagRepositoryContract`;<br>- **Known limitations:** OQ-05 (`.` and `..` titles can't be completed over HTTP) is missing, although the malformed-escape limit is listed. | Add the two `/api/tags` flows and the `400`. Add TD-14 and the tag contract to the testing table and the database playbook. Add OQ-05 to Known limitations. All of this is doc-sync work. |
| 9 | Strayed | Low | `README.md:36`, `:39-42` ↔ `openapi.yaml:54`, `:125`, `:142`, `:167`; `src/presentation/tag/http/tags.ts:30-34` | **New.** The README API table leaves out some `400` responses that the code returns and openapi documents:<br>- `GET /api/tasks?overdue=true` (an unsupported variant);<br>- `GET /api/tags` and `GET /api/tags/{tagId}/tasks` (any query parameter);<br>- `POST /api/tags` (malformed JSON and a missing name; the task row lists malformed JSON). | Add the `400`s, or add one line under the table: "Every endpoint returns `400` for malformed JSON or unsupported query parameters". |
| 10 | Strayed | Low | `DELIVERY-ROADMAP.md:61`, `:68`, `:467`; `CLAUDE.md:73`; `TECH-SPEC.md:482` (R-1) | **New.** Several gate consequences still name slices that have merged:<br>- OQ-02 "reject": "re-plan PR-03 before starting it" (roadmap §2), the §7 stop condition "(OQ-02 for PR-03)", and CLAUDE.md's example "OQ-02 'reject' means PR-03 has to be re-planned";<br>- R-1: "Decide OQ-02 before FR-04 starts";<br>- OQ-09 "show": "re-plan PR-05 and PR-06 first".<br>PR-03 and PR-05 are merged, so the real consequence is now rework of shipped code and tests. An agent citing CLAUDE.md would state a consequence that no longer applies. | Restate them as rework. OQ-02 "reject": FR-01 gains the Clock, and `e2e/fr-04-overdue.spec.ts` plus R-1 options (a)/(b) need a new slice. OQ-09 "show": rework `task-view.ts`, the openapi `Task` schema and PR-05's e2e, and re-plan PR-06. Update CLAUDE.md's example to match. |
| 11 | Strayed | Low | `DELIVERY-ROADMAP.md:3`, `:20`, `:23`, `:454` | **New.** Leftovers in the roadmap status text:<br>- the header says it was built "from TECH-SPEC v0.3" (the spec is now v0.3.2; v0.3.1 changed PR-01's malformed-escape row, which the roadmap took in);<br>- the mermaid subgraphs "Wave 0b: tag foundation" and "Wave 1: features (4 parallel)" aren't marked merged, although Wave 0 is;<br>- §7 still says "Wave 0b has 1, Wave 1 has 4, Wave 2 has 2. That's 7 more `slice-builder` runs" (2 remain). | Header: "TECH-SPEC v0.3.2". Mark both subgraphs "(merged)". §7: "Waves 0 to 1 done (8 runs); Wave 2 has 2." |
| 12 | Strayed | Low | `WORKPLAN.md:11`, `:13`, `:14` | r3 #2 again: the header line was updated, but the cells weren't:<br>- step 2 says spec "Now v0.3" (it is v0.3.2);<br>- step 4 says roadmap "Now v0.2 … (Wave 0 merged; …)" (it is v0.2.1, with Waves 0, 0b and 1 merged);<br>- step 5 lists reports up to r3. | Update the three cells, and add r4 to step 5. |
| 13 | Strayed | Low | `e2e/fr-05-08-tags-api.spec.ts:178` ↔ `TECH-SPEC.md:433`, `DELIVERY-ROADMAP.md:321` | **New.** The by-tag e2e test is tagged `@D-16` ("PENDING first, then COMPLETE"), but every task in it is PENDING (`:199`). Its title cites OQ-07, which isn't in its tags. A grep for `@D-16` reports e2e coverage that doesn't exist. D-16 is covered by `ordering.test.ts:113` and `fr-05-08-tags.test.ts:205`. The e2e COMPLETE group comes with PR-04's D-15 journey. | Retag it `@FR-08 @OQ-07`. PR-04 may edit only tags in this file (§5, A²), so it can do this when it re-tags `@new`, and tag its D-15 journey `@D-16`. |

**Checks requested for this run:**
- **Doc-sync of Wave 0b and Wave 1: mostly consistent with the code** (exceptions: #6, #8, #9).
  - **ADRs:** ADR-023 to ADR-029 map one-to-one onto TD-03, TD-04, TD-05, TD-13, TD-14, TD-15 and TD-16. They are all marked "Default, pending sign-off", which agrees with spec §2 ("Default, built") and the roadmap header. Each ADR claim matches the code:
    - ADR-023: `update` passes `change` a copy; an identity change is a plain `Error` (`in-memory-task-repository.ts:28-43`);
    - ADR-024: FR-03, FR-04 and FR-08 filter and sort in use cases with `ordering.ts`;
    - ADR-025: the path is decoded once in `complete.ts:31-41`;
    - ADR-026: link records store the title as given and compare with `toTaskKey`;
    - ADR-027: `IdGenerator`, plus the lint bans merged into the `application/` boundary patterns (`eslint.config.mjs:58-67`, `:85-89`);
    - ADR-028 and ADR-029: `tags.ts`.
  - **Directory map:** matches `src/` file for file. Only test files (apart from the `composition/` ones) are left out, as before.
  - **Request flows:** the task flows and the two `{tagId}/tasks` flows match the code. Gaps: #8.
  - **Error table:** matches `presentation/shared/errors.ts`. Every `ConflictError` case listed (duplicate title, already complete, duplicate tag name, already tagged) exists in the code.
  - **Layer table:** matches `eslint.config.mjs`, including the TD-14 import bans.
- **openapi 0.2.1-draft against `app/api/**`:** all 7 operations exist, with matching methods, paths, success and error codes, and schemas:
  - `Task` and `Tag` match `TaskView` and `TagView` exactly;
  - the request bodies are strict;
  - `TagTaskRequest` is `{ title }`, and a body `tagId` gets `400`;
  - collections are `{ data }`;
  - Problem bodies omit `errors` when it is empty.

  The only contradiction is #6 (a blank `tagId`).
- **README:** the scripts match `package.json` (`lint:fix` and `test:watch` aren't listed, which is fine). The API table has 9 rows, matching openapi, with omissions (#9).
- **Roadmap v0.2.1:**
  - Waves 0b and 1 are marked merged, and the PR numbers match `git log` (#5, #9, #7, #6, #8);
  - every Owns path on a merged card exists;
  - every Wave 1 test checkbox maps to a real test.
- **CLAUDE.md:** the state line and the `buildContainer({ tasks, clock, tags, ids })` line are current. The only stale item is #10's OQ-02 example.
- **Requirement IDs on new tests (CLAUDE.md:93-94):**
  - every Vitest `describe` in the 10 new or changed test files starts with double-quoted IDs, or sits inside one that does (the contract's `"tags"` and `"links"`, and `lint-rules`' `describe.each`);
  - every new Playwright test carries `@FR-`, `@NFR-` or `@D-` tags plus `@new`;
  - only #13's tag is inaccurate.
- **Stale references:** none apart from the findings. Every named agent, skill, template and existing file exists.
- **ID inventory:**
  - **Sets:** FR-01..08, NFR-01..04, D-01..17, OQ-01..09, TD-01..17, R-1..10, ADR-001..029, and PR-00a/b/c/d plus PR-01..06.
  - **Orphans:** none. No reference to an ID that isn't defined.

## Traceability chain

| ID | Brief | Spec § | Matrix | Roadmap | Code | Tagged test | Status |
|---|---|---|---|---|---|---|---|
| FR-01 | :47-53 | §4 | ✅ | Delivered (step 1, PR-00b) | ✅ | ✅ `task.test.ts:5`, `create-task.test.ts:27,59`, `task-repository.contract.ts:36`, `fr-01-create.spec.ts:21,35,55`, `api-conventions.spec.ts:27,39` | Delivered |
| FR-02 | :55-61 | §3.2, §5, §8.1 | 9 rows | PR-01 (merged) | ✅ `lifecycle.ts`, `complete-task.ts`, `update()`, `http/complete.ts`, `api/tasks/[title]/route.ts`, `completeTaskAction`, `TaskRow` | ✅ `lifecycle.test.ts:18`, `fr-02-complete.test.ts:47,68,79,90,102`, `contract.ts:72`, `fr-02-complete.spec.ts:37-227` | Delivered |
| FR-03 | :63-70 | §3.1, §3.3, §6, §8.2 | 7 rows | PR-02 (merged); PR-04 (COMPLETE-exclusion e2e) | ✅ `list-tasks-by-priority.ts`, dispatch entry, `priority-view.tsx` | ✅ `fr-03-list-by-priority.test.ts:46,72,113,138`, `fr-03-list-by-priority.spec.ts:48,64,73,93`, `api-conventions.spec.ts:51` | Delivered (one e2e row in PR-04) |
| FR-04 | :72-82 | §3.1, §3.4, §7 | 8 rows | PR-00a, PR-03 (merged); PR-04 ("completing removes it") | ✅ `get-overdue-tasks.ts`, dispatch entry, `overdue-view.tsx` | ✅ `ordering.test.ts:20`, `fr-04-overdue.test.ts:45-134`, `fr-04-overdue.spec.ts:33,59` | Delivered (one e2e row in PR-04) |
| FR-05 | :84-91 | §14.1, §14.2, §14.4, §14.5 | 5 rows + UI | PR-00d, PR-05 (merged); PR-06 | ✅ `tag.ts`, `create-tag.ts`, `POST /api/tags` | ✅ `tag.test.ts:14,40`, `create-tag.test.ts:17`, `fr-05-08-tags.test.ts:46`, `tag-repository.contract.ts:17`, `fr-05-08-tags-api.spec.ts:47,65` | Core + API delivered; UI planned |
| FR-06 | :93-98 | §14.2, §14.4, §14.5 | 1 row + UI | PR-00d, PR-05 (merged); PR-06 | ✅ `list-tags.ts`, `GET /api/tags` | ✅ `fr-05-08-tags.test.ts:93`, `contract.ts:60,66`, `fr-05-08-tags-api.spec.ts:85,204` | Core + API delivered; UI planned |
| FR-07 | :100-108 | §14.2, §14.4, §14.5 TD-15 | 9 rows + UI | PR-00d, PR-05 (merged); PR-06 | ✅ `tag-task.ts`, `link()`, `POST /api/tags/{tagId}/tasks` | ✅ `tag-task.test.ts:17`, `fr-05-08-tags.test.ts:117`, `contract.ts:100-142`, `fr-05-08-tags-api.spec.ts:98,122,158,213` | Core + API delivered; UI planned |
| FR-08 | :110-118 | §14.1, §14.4, §14.5 TD-16 | 6 rows + UI | PR-00d, PR-05 (merged); PR-04 (D-15); PR-06 | ✅ `list-tasks-by-tag.ts`, `GET /api/tags/{tagId}/tasks` | ✅ `ordering.test.ts:113`, `list-tasks-by-tag.test.ts:17`, `fr-05-08-tags.test.ts:205`, `fr-05-08-tags-api.spec.ts:178,204` | Core + API delivered; D-15 e2e and UI planned |
| NFR-01 | :126 | §3.4, TD-08, §14.3 TD-14 | ✅ | PR-00a, PR-00d, PR-03 (merged) | ✅ `Clock`, `IdGenerator`, TD-08 and TD-14 lint | ✅ `lint-rules.test.ts:23,47`, `fr-04-overdue.test.ts:110` | Delivered |
| NFR-02 | :127 | §4, §5, §8.4, §14 | ✅ | PR-00b, PR-01, PR-05 (merged) | ✅ strict schemas everywhere; malformed JSON `400`; `404`/`409` | ✅ `create-task.test.ts:59`, `fr-02-complete.test.ts:79,102`, `fr-03…test.ts:113`, the three `application/tag/*.test.ts`, `api-conventions.spec.ts:15,27,51`, `fr-02-complete.spec.ts:59,77,93,106`, `fr-05-08-tags-api.spec.ts:65,122` | Delivered |
| NFR-03 | :128 | §3.5, §14 | ✅ | PR-01, PR-02, PR-03, PR-00d, PR-05 (merged) | ✅ copies in both adapters and every use case | ✅ `contract.ts` (task and tag), `fr-02…test.ts:57`, `fr-03…test.ts:138`, `fr-04…test.ts:134`, `fr-05-08-tags.test.ts:105,193,260` | Delivered |
| NFR-04 | :129 | §3.1, §7 | ✅ | PR-00a, PR-03 (merged) | ✅ `PRIORITY_RANK`, applied in FR-04 | ✅ `ordering.test.ts:43`, `fr-04-overdue.test.ts:74`, `fr-04-overdue.spec.ts:33,59` | Delivered |
| D-01 | :164 | §3.1, §8.1 | ✅ | Delivered | ✅ `toTaskKey` (create, update, tag, links) | ✅ `task.test.ts:31`, `fr-02-complete.test.ts:68`, `fr-05-08-tags.test.ts:117`, `fr-02-complete.spec.ts:48`, `fr-05-08-tags-api.spec.ts:98` | Delivered (provisional) |
| D-02 | :165 | §3.1, §5 | ✅ | PR-01 (merged) | ✅ `completeTask` | ✅ `lifecycle.test.ts:18`, `fr-02-complete.test.ts:90`, `fr-02-complete.spec.ts:67,227` | Delivered |
| D-03 | :166 | §3.1, §7 | ✅ | PR-00a, PR-03 | ✅ `isOverdue` | ✅ `ordering.test.ts:20`, `fr-04-overdue.test.ts:45`, `fr-04-overdue.spec.ts:33` | Delivered |
| D-04 | :167 | §3.1, §6 | ✅ | PR-00a, PR-02 | ✅ comparators | ✅ `ordering.test.ts:62,90`, `fr-03…test.ts:72`, `fr-03…spec.ts:48,73` | Delivered |
| D-05 | :168 | §4, §6 | ✅ | Delivered; PR-02 | ✅ (message written twice, #3) | ✅ `create-task.test.ts:27`, `fr-03…test.ts:113`, `fr-03…spec.ts:64,93` | Delivered |
| D-06 | :169 | §4 | ✅ | Delivered | ✅ | ✅ `create-task.test.ts:27` | Delivered |
| D-07 | :170 | §4 | ✅ | Delivered | ✅ | ✅ `task.test.ts:5` | Delivered |
| D-08 | :171 | §8.3 TD-07 | ✅ | Delivered (PR-00b) | ✅ Problem Details, `ActionResult` | ✅ `api-conventions.spec.ts:15`, `fr-01-create.spec.ts:55` | Delivered |
| D-09 | :172 | §1, §5-§7, §14.4 | n/a | n/a | ✅ `ctx` on every use case | n/a | Delivered |
| D-10 | :173 | §3.1, §7 | ✅ | PR-00a, PR-03 | ✅ `compareByTitleKey` | ✅ `ordering.test.ts:90`, `fr-04-overdue.test.ts:98` | Delivered (provisional) |
| D-11 | :174 | §8, §8.1 TD-05 | ✅ | PR-00b, PR-01, PR-05 (merged) | ✅ PATCH and tag routes carry bodies | ✅ `fr-02-complete.spec.ts:37,106`, `api-conventions.spec.ts:71` | Delivered |
| D-12 | :175 | §14, §14.1, §14.2 | 3 rows | PR-00d, PR-05 (merged); PR-06 | ✅ `createTag`, `toTagKey`, link records | ✅ `tag.test.ts:14,40`, `fr-05-08-tags.test.ts:46`, `contract.ts:42`, `fr-05-08-tags-api.spec.ts:47` | Core + API delivered |
| D-13 | :176 | §14 (openapi `Tag.name`) | 1 row | PR-05 (merged) | ✅ no length check | ✅ `tag.test.ts:26`, `fr-05-08-tags.test.ts:84` | Delivered |
| D-14 | :177 | §14.4 | 2 rows | PR-05 (merged) | ✅ strict create schema; any status taggable | ✅ `fr-05-08-tags.test.ts:117,140`, `fr-05-08-tags-api.spec.ts:213` | Delivered |
| D-15 | :178 | §14 intro | 1 row | PR-04 | ✅ by construction (no untag path) | – (PR-04 journey) | Planned (test) |
| D-16 | :179 | §14.1, §14.4 | 1 row | PR-00d, PR-05 (merged); PR-04 (e2e) | ✅ `STATUS_RANK`, `compareByStatusPendingFirst` | ✅ `ordering.test.ts:113`, `fr-05-08-tags.test.ts:205` (e2e tag inaccurate, #13) | Delivered (core + API) |
| D-17 | :180 | §13, §14 intro, §14.5 | (query-parameter `400` row) | §6 | ✅ only four operations; tag GETs reject query parameters | ✅ `fr-05-08-tags-api.spec.ts:204` | Delivered (mostly exclusions) |
| Entry points | :131-138 | §8, §9, §14.5, §14.6 | ✅ | PR-00b, PR-00c, PR-01 to PR-03, PR-05 (merged); PR-06 | UI: create, complete, all / priority / overdue views. API: all 7 operations. | ✅ `entry-points.spec.ts:22,43,67`, the e2e files above | Partial (tags UI, PR-06) |

**Backward trace:** every module, route, component, port method, spec section and slice traces to an FR, NFR, D, TD, entry point or ADR.
- `list-tasks.ts` traces to the entry point.
- `lint-rules.test.ts` "ADR-002" traces to ADR-002 and ADR-009.
- `titleFromPath`'s `catch` is a documented defensive guard (§8.1).
- The `fr-02-complete.spec.ts:227` revert test traces to §5 UI.
- The TD-12 media-type tests (`api-conventions.spec.ts:39`, `fr-02-complete.spec.ts:123`) trace to TD-12.
- The code stays inside the brief's Out-of-scope list and D-17: no edit, reopen, rename or delete; no untag or tag attributes; no tagging at create; no combined queries; no single-resource `GET`.

**No Overbuilt findings.**

## Gates

| TD/OQ | State | Gates |
|---|---|---|
| TD-01, TD-02, TD-08, TD-10 | decided (ADR-014, 015, 018, 020) | PR-00a (merged) |
| TD-06, TD-07, TD-12 | decided (ADR-016, 017, 022) | PR-00b (merged) |
| TD-09, TD-11 | decided (ADR-019, 021) | PR-00c (merged) |
| TD-13, TD-14 | deferred+default (C, B), built (ADR-026, 027) | PR-00d (merged); sign-off pending |
| TD-03, TD-05 | deferred+default (B, B), built (ADR-023, 025; the malformed-escape limit is signed off) | PR-01 (merged); sign-off pending |
| TD-04 | deferred+default (A), built (ADR-024) | PR-02, PR-03, PR-05 (merged); sign-off pending |
| TD-15, TD-16 | deferred+default (A, A), built (ADR-028, 029) | PR-05 (merged); sign-off pending |
| TD-17 | deferred+default (A) | PR-06 |
| OQ-01 | deferred+default (provisional D-01) | none; pinned tests in PR-00a and PR-00d (R-4, R-7) |
| OQ-02 | deferred+default (allowed) | PR-03 merged on the default; the "reject" consequence is stale (#10) |
| OQ-03 | deferred+default (title A-Z, D-10) | PR-03 (merged) |
| OQ-04 | deferred+default (no limit; `431` pinned) | PR-01 (merged) |
| OQ-05 | deferred+default (accepted limitation; pinned by `fr-02-complete.spec.ts:156`) | PR-01 (merged) |
| OQ-06 | deferred+default (reject, `409`) | PR-05 (merged) |
| OQ-07 | deferred+default (D-04 order) | PR-05 (merged) |
| OQ-08 | deferred+default (`404`) | PR-05 (merged) |
| OQ-09 | deferred+default (not shown) | PR-06; the "show" consequence names merged PR-05 (#10) |

No gate is unowned. The product owner decides, with the peer engineers. Seven TDs are now built on defaults that are pending sign-off. If sign-off picks a different option, that means rework of merged code, not a re-plan. The roadmap doesn't say this yet: see #10 for the analogous OQ wording.

## Checks run

- `pnpm check`: **passed.** Lint and typecheck are clean; 15 test files, 178 tests.
- e2e: not run here, per the skill and the brief. The orchestrator ran the full suite on merged `main`: 40 passed.
- `.claude/settings.json`: no e2e allow rules for 3113, 3105 or 3106. This is intentional (roadmap §7 gives it to the product owner) and isn't counted. Only 3106 (PR-06) is still needed.
- `bootstrap/` was not read and was excluded from every search.
- **Planned, not drift:**
  - PR-04: `e2e/journeys.spec.ts` (FR-03 COMPLETE exclusion, FR-04 "completing removes it", FR-08 / D-15) and re-tagging the Wave 0 and 1 e2e tests from `@new` to `@regression`;
  - PR-06: `presentation/tag/actions.ts`, `presentation/tag/queries.ts`, `presentation/tag/components/*`, `views/by-tag-view.tsx` and its `views.ts` registration, the row tag control in `task-row.tsx` and `task-list.tsx`, the `page.tsx` Tags section, and `e2e/fr-05-08-tags-ui.spec.ts`.

**Fix first:** before Wave 2 starts, add #2 to the PR-06 card and #13 to the PR-04 card (both slices own those files). Then one doc sweep for #6, #8 to #12 (all wording). Then a small cleanup PR for #1, #3, #4, #5 and #7. None of those files is owned by a Wave 2 slice, so the cleanup PR can run in parallel with Wave 2 without conflicts.
