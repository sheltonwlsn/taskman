# Drift check: 2026-12-04 (r5, Wave 2 doc-sync, final run for this roadmap)

Scope: branch `docs/wave2-sync` @ `2684aab` (every roadmap wave merged on `main` @ `4c9697e`: PR-00a/b/c, PR-00d, PR-01, PR-02, PR-03, PR-05, PR-04 (#12), PR-06 (#13), plus the r4 cleanup PR #11; this branch adds the Wave 2 doc-sync). The working tree is clean. · **Verdict: DRIFT FOUND (0 Missed, 0 Overbuilt, 7 Strayed)**

Read-only audit following `.claude/skills/drift-check/SKILL.md`. There are no High or Med findings: all 7 are Low. No requirement is unmet or wrongly met.

- **Nothing is planned any more.** Every FR, NFR, D, TD and §10.3 matrix row has code and a tagged test (see Traceability chain). Every Owns path on every card exists, and no PR-04 or PR-06 commit touches a file outside its card (`git show --stat 4439751`, `9d328fe`). PR-04's edits to the Wave 0 and 1 e2e files are tag-only.
- **Recorded, not drift:**
  - `.claude/settings.json` has no e2e allow rules for ports 3105, 3106 or 3113 (the product owner's call; roadmap §7, `DELIVERY-ROADMAP.md:461`).
  - ADR-023 to ADR-030 and OQ-01 to OQ-09 are defaults pending sign-off.
- **Known item:** `e2e/fr-03-list-by-priority.spec.ts:99` is confirmed and classified as #1.
- **Earlier report today:** `drift-check-2026-12-04-r4.md`. All 13 findings were re-verified (see Dispositions): 10 are fixed, and 3 are partly fixed and carried into this report (#2 as #1, #6 as #3, #10 as #4).
- **Stop rule:** roadmap §7 (`:469`) stops delivery on any Missed or Strayed finding. No wave remains, so these go to a final small cleanup PR (code and tests) and a doc sweep.


## Dispositions (orchestrator, same branch)

| r5 # | Disposition |
|---|---|
| 1 | **Open: test-only follow-up.** Change the dead "No tasks yet." checks in `fr-03-list-by-priority.spec.ts` (and `fr-05-08-tags-ui.spec.ts`) to the current copy. |
| 2 | **Open: test-only follow-up.** Re-tag the 9 Wave 2 e2e tests (`journeys.spec.ts`, `fr-05-08-tags-ui.spec.ts`) from `@new` to `@regression`, now that they're merged. |
| 3 | **Open: comment-only follow-up.** Reword the comments in `presentation/tag/http/tags.ts` (blank id is `400`) and `views.ts` ("Wave 1 slices"). |
| 4 | **Fixed.** Roadmap §7 stop conditions and the OQ-09 gate describe rework of shipped code. |
| 5 | **Fixed.** ARCHITECTURE (directory map, UI flow, ADR-030) says the by-tag view reads the tags again for its picker. |
| 6 | **Fixed.** The roadmap's PR-00c contract is the single list of pinned names, including "Task views", "Priorities" and the view links. TECH-SPEC §14.6 points to it. The row-text wording matches §14.6. |
| 7 | **Fixed.** ARCHITECTURE Known limitations has the very-large-tag-name limit (R-10). |

#1 to #3 touch test and source files, not docs, so they are outside doc-sync. None changes behaviour.

## Dispositions (r4 #1 to #13)

| r4 # | Disposition | Evidence |
|---|---|---|
| 1 | **Fixed** | `query.ts:41-45`: "The dispatch table: one entry per supported combination (TD-06)", describing all three entries. |
| 2 | **Partly fixed**; still open as r5 #1 | `task-list.tsx:28` shows the neutral "No tasks to show.", and the tag view test asserts it (`fr-05-08-tags-ui.spec.ts:161`). The `fr-03` assertion at `:99` still checks for "No tasks yet.", which can no longer appear. |
| 3 | **Fixed** | `application/task/priority-input.ts:9` holds the one D-05 schema and message. `create-task.ts:16` and `list-tasks-by-priority.ts:14` both use it, and `query.ts:53` reuses the latter's shape. ARCHITECTURE's directory map lists it (`:70`). |
| 4 | **Fixed** | §10.3 row `TECH-SPEC.md:444`. `composition/process-wide-store.test.ts:23` seeds `globalThis.__taskManagerRepos = { tasks }`, drives `getContainer()`, and asserts the same store object gains `tags` and keeps its tasks. A refactor back to `??= { tasks, tags }` would fail `:47`. |
| 5 | **Fixed** | `task.test.ts:23`, `:29` use `toSatisfy(isValidationError)`. No `toThrow(<ErrorClass>)` or `instanceof` on a domain error remains in `src/` or `e2e/`. |
| 6 | **Partly fixed**; still open as r5 #3 | `TECH-SPEC.md:596` and `openapi.yaml:151-152` now say a blank id is `400`. The comment in `presentation/tag/http/tags.ts:16-17` still says "never a 400". |
| 7 | **Fixed** | `presentation/task/http/create.ts` holds `createTaskFromHttp`; `app/api/tasks/route.ts:18-20` only delegates. |
| 8 | **Fixed** | ARCHITECTURE flows for `GET`/`POST /api/tags` and the by-tag `400` (`:132-134`); testing table covers TD-14 and the tag contract (`:208`, `:210`); database playbook covers `TagRepository` (`:228-229`); Known limitations lists OQ-05 (`:251`). |
| 9 | **Fixed** | `README.md:36`, `:39-42` list every `400`. |
| 10 | **Partly fixed**; still open as r5 #4 | Fixed in roadmap §2 OQ-02 (`:62`), TECH-SPEC R-1 (`:483`) and `CLAUDE.md:73`. The §7 stop condition "(OQ-02 for PR-03)" (`DELIVERY-ROADMAP.md:469`) is unchanged, and the OQ-09 row (`:69`) has since gone stale too, because PR-06 merged. |
| 11 | **Fixed** | Roadmap header cites spec v0.3.4 (`:3`), all four mermaid subgraphs say merged (`:14-32`), and §7 counts 10 runs with none remaining (`:456`). |
| 12 | **Fixed** | `WORKPLAN.md:11` (spec v0.3.4), `:13` (roadmap v0.2.2, all merged) and `:14` (reports up to r4). |
| 13 | **Fixed** | `fr-05-08-tags-api.spec.ts` by-tag test is tagged `@FR-08 @OQ-07`. The D-15 journey is tagged `@FR-08 @D-15 @D-16` (`journeys.spec.ts:125`) and really has a COMPLETE group (`:151-152`). |

## Findings

| # | Type | Severity | Where | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Strayed | Low | `e2e/fr-03-list-by-priority.spec.ts:99` ↔ `src/presentation/task/components/task-list.tsx:28`; `DELIVERY-ROADMAP.md:348` ↔ `:419` | **Known item, confirmed** (r4 #2, partly fixed). The invalid-priority UI test asserts `getByText("No tasks yet.")` has count 0. That copy no longer exists anywhere in `src/`, so the assertion is vacuous: it can't fail. The meaningful check (no empty-state text when there is no list) would be on "No tasks to show.". **Cause:** the PR-06 card asked PR-06 to "keep the empty-view assertion in `fr-03-list-by-priority.spec.ts` meaningful", but the §5 matrix gives PR-06 no right to touch `e2e/fr-0N-*.spec.ts`, and PR-04 could change only tags there (A²). No slice could make the edit. `fr-05-08-tags-ui.spec.ts:162` repeats the dead assertion; it's harmless there, because `:161` asserts the new copy positively. | In a final test-only PR: change `:99` to `expect(page.getByText("No tasks to show.")).toHaveCount(0)` (the line above already asserts no list). Optionally drop `fr-05-08-tags-ui.spec.ts:162`. |
| 2 | Strayed | Low | `e2e/journeys.spec.ts:43`, `:58`, `:85`, `:101`, `:125`; `e2e/fr-05-08-tags-ui.spec.ts:48`, `:76`, `:121`, `:139` ↔ `TECH-SPEC.md:373` (§10.1), `ARCHITECTURE.md:213`, `DELIVERY-ROADMAP.md:324` | **New.** §10.1 says a PR's `@new` e2e tests "become `@regression` once merged", and ARCHITECTURE says `@regression` marks shipped behaviour. All 9 Wave 2 tests are merged and still tagged `@new`, with no `@regression`. In earlier waves the next wave re-tagged them (PR-04 did Waves 0 to 1). The roadmap ends at Wave 2, and PR-04's card explicitly leaves PR-06's file alone, so nobody owns this step. A CI run of `--grep @regression` would skip the cross-feature journeys and the whole tags UI. | Re-tag the 9 tests `@new` → `@regression` (tags only) in the same final PR as #1. Or add to §10.1: "the last wave's tests are re-tagged by the next change that touches them". |
| 3 | Strayed | Low | `src/presentation/tag/http/tags.ts:16-17` ↔ `TECH-SPEC.md:596`, `openapi.yaml:151-152`, `src/application/tag/tag-task.ts:19`, `list-tasks-by-tag.ts:18-20`; `src/presentation/task/components/views.ts:26` | r4 #6, **partly fixed**. The spec and openapi now say a blank `tagId` is a `400`, and the code does that. The module comment in `tags.ts` still says "Any id that matches no tag is a 404 from the use case, never a 400", so the code contradicts its own comment. **Also stale:** `views.ts:26` says "Wave 1 slices each append one entry", but PR-06 appended `byTagView` in Wave 2. | Reword `tags.ts:16-17`: "Any non-blank id that matches no tag is a 404 from the use case; a blank one is a 400 (`errors.tagId`)." Reword `views.ts:26`: "One entry per view; each feature slice appended its own." Comments only; put them in the same final PR. |
| 4 | Strayed | Low | `DELIVERY-ROADMAP.md:469`, `:69` | r4 #10, **partly fixed**, plus one new case. Two gate consequences still name merged slices:<br>- **§7 stop conditions:** "an undecided gate whose default is 're-plan' (OQ-02 for PR-03)". OQ-02's default is "allowed" (§2 `:62`), not re-plan, and PR-03 merged long ago.<br>- **§2 OQ-09:** "If decided 'show': re-plan PR-06 before it starts". PR-06 has merged, so "show" now means reworking shipped UI as well as PR-05 code: `TaskRow`, the OQ-09 assertion `not.toContainText(tag.name)` (`fr-05-08-tags-ui.spec.ts:99`), `TaskView` and the openapi `Task` schema. | §7: drop the OQ-02 example (no gate defaults to re-plan any more), or replace it with "an OQ or TD decided against its default (rework, TECH-SPEC §12)". §2 OQ-09: "If decided 'show': a new slice reworks shipped code: `TaskView`, the openapi `Task` schema, `TaskRow` and the OQ-09 assertions in PR-05's and PR-06's e2e". |
| 5 | Strayed | Low | `ARCHITECTURE.md:106`, `:139`, `:142`, `:287` (ADR-030) ↔ `src/presentation/task/components/views/by-tag-view.tsx:18`, `src/presentation/tag/components/tag-list-provider.tsx:11` | **New.** ARCHITECTURE says `TagListProvider` reads `getTagViews()` "once" and gives "one tag list for the page", and ADR-030 says one provider "shares the tag list". The tag view is a Server Component and can't use the client context, so it calls `getTagViews()` a second time for its picker. On `/?view=tag` the page reads the tag list twice. That's harmless with the in-memory store (D-17: tags are never deleted), but the as-built description is wrong. | Doc fix (preferred): ":142 … renders its own picker from a second `getTagViews()` read". Or make the picker a small client component that uses `useTags()`, so the claim becomes true. |
| 6 | Strayed | Low | `TECH-SPEC.md:628-629` (§14.6) ↔ `DELIVERY-ROADMAP.md:140`, `:354`; `src/presentation/task/components/task-row.tsx:68`, `tag-task-control.tsx:74-82`; `e2e/fr-03-list-by-priority.spec.ts:78`, `fr-05-08-tags-ui.spec.ts:31-37` | **New.** The pinned UI contract differs between the docs:<br>- **Pinned names:** §14.6 pins 5 accessible names. The roadmap's PR-00c contract (`:140`) lists 8 (adding the list "Tags", the navigation "Choose a tag" and the view link "By tag"), which matches the code and what `fr-05-08-tags-ui.spec.ts` locates with `exact: true`.<br>- **Names the contract omits:** neither list includes the navigation names "Task views" and "Priorities" or the link "By priority", which Wave 1 tests locate.<br>- **Row text:** the PR-06 card says "The closed row control adds no row text", but every confirmed row now carries the "Tag task" button text. §14.6 (`:628`) states the narrower, true rule ("no text that existing tests match rows on").<br>No test breaks, but a later UI change has two partial lists to preserve. | Make the roadmap PR-00c contract the single list, and have §14.6 point to it instead of listing names. Add "Task views", "Priorities" and the view-link labels. Reword `:354` to the §14.6 wording. |
| 7 | Strayed | Low | `ARCHITECTURE.md:239-252` (Known limitations) ↔ `TECH-SPEC.md:492` (R-10 b) | **New** (the limit only exists now that the tags UI is built). R-10(b) accepts as a documented limit that a tag name over about 1 MB works through the API but fails through the UI, because Server Actions cap bodies at 1 MB and fail with a framework error, not a D-08 message. ARCHITECTURE's Known limitations, the as-built list that already carries the analogous malformed-escape and OQ-05 limits, doesn't mention it. | Add a bullet: "A tag name over about 1 MB can be created through the API but not the UI (Server Action body limit; TECH-SPEC R-10, while D-13 stands)." |

**Checks requested for this run:**
- **Nothing is planned any more: confirmed.** Every requirement, decision, TD and §10.3 matrix row has code and at least one tagged test. The Wave 2 rows are covered as follows:
  - FR-03 COMPLETE exclusion: `journeys.spec.ts:43`, `:58`;
  - FR-04 "completing removes it": `:85`, `:101`;
  - FR-08 / D-15: `:125`;
  - TD-10 / §14.7 store upgrade: `process-wide-store.test.ts:23`;
  - FR-05 to FR-08 UI / TD-17: `fr-05-08-tags-ui.spec.ts:48`, `:76`, `:121`, `:139`.
- **As-built UI against TECH-SPEC §9 and §14.6 and the PR-00c contract.** It matches apart from #6:
  - **Tags section:** the input "Tag name" (`create-tag-form.tsx:33-43`) and button "Create tag"; field and conflict errors use `aria-describedby` and `aria-invalid`; there's no optimistic row; each tag links to `/?view=tag&tag={id}` (`tags-section.tsx:27`).
  - **Row control:** a "Tag task" button that reveals a select "Tag" and a button "Apply tag", for that row only. It's hidden on optimistic rows (`task-row.tsx:68`) and when no tags exist (`tag-task-control.tsx:28`). Conflict and not-found messages show on the row, linked with `aria-describedby`. Rows don't show their tags (OQ-09; asserted at `fr-05-08-tags-ui.spec.ts:99`).
  - **Tag view:** registered `optimisticCreate: false` (`by-tag-view.tsx:56`). It renders its own picker (navigation "Choose a tag" with `aria-current`). With no `tag`: picker only, no message. With an unknown, blank or repeated `tag`: picker, no list and the use case's message. The selector gains only the "By tag" link.
  - **Empty state:** `TaskList` shows "No tasks to show." under an empty "Tasks" list, so "no list" stays distinguishable from "empty result". It's asserted in the tag view (`:159-161`).
  - **Names:** no new name contains "Title", "Priority" or "Add task", so the Wave 0 and 1 tests' non-exact locators still match exactly one control. New tests use `exact: true`.
  - **Not covered by e2e:** "hidden on pending rows" and "hidden when no tags exist" aren't e2e-tested. The second can't be set up on a shared store (noted at `fr-05-08-tags-ui.spec.ts:7`). Neither is a §10.3 row, so this isn't counted.
- **Doc-sync of Wave 2 is consistent with the code**, apart from #5 and #7:
  - **ADR-030:** matches `page.tsx:15-20` and the registry.
  - **Directory map:** matches `src/` file for file (only non-composition test files, `globals.css` and `favicon.ico` are left out, as before).
  - **TECH-SPEC v0.3.4:** §1 and §2 mark everything built, and TD-17 is "Default, built (ADR-030)".
  - **Roadmap v0.2.2:** PR #12 and #13 match `git log`, and every card is ticked.
  - **CLAUDE.md and WORKPLAN:** the state lines are current.
- **openapi 0.2.1-draft against `app/api/**`:** all 7 operations exist with matching methods, paths, codes and schemas. The only change since r4 (blank `tagId`, `:151-152`) matches the code. The description's "built (Wave 1)" is still accurate, because the API was complete in Wave 1.
- **README:** the scripts match `package.json`; the API table has 9 rows with every `400` (r4 #9 fixed).
- **Layer table and error table:** `eslint.config.mjs` and `presentation/shared/errors.ts` are unchanged since r4, and both still match.
- **Requirement IDs on tests (CLAUDE.md:93-94):** every Vitest `describe` in the 16 test files starts with double-quoted IDs, or sits inside one that does. Every Playwright test carries ID tags plus `@new` or `@regression`; the only inaccuracy is #2.
- **Stale references:** none apart from the findings. Every named file, agent, skill and template exists.
- **ID inventory:**
  - **Sets:** FR-01..08, NFR-01..04, D-01..17, OQ-01..09, TD-01..17, R-1..10, ADR-001..030, and PR-00a/b/c/d plus PR-01..06.
  - **Orphans:** none. No reference to an ID that isn't defined.

## Traceability chain

| ID | Brief | Spec § | Matrix | Roadmap | Code | Tagged test | Status |
|---|---|---|---|---|---|---|---|
| FR-01 | :47-53 | §4 | ✅ | Delivered (step 1, PR-00b) | ✅ `task.ts`, `create-task.ts`, `http/create.ts`, `CreateTaskForm` | ✅ `task.test.ts:15`, `create-task.test.ts:27,59`, `task-repository.contract.ts:36`, `fr-01-create.spec.ts:21,35,55`, `api-conventions.spec.ts` | Delivered |
| FR-02 | :55-61 | §3.2, §5, §8.1 | 9 rows | PR-01 (merged) | ✅ `lifecycle.ts`, `complete-task.ts`, `update()`, `http/complete.ts`, `completeTaskAction`, `TaskRow` | ✅ `lifecycle.test.ts:18`, `fr-02-complete.test.ts:47-102`, `contract.ts:72`, `fr-02-complete.spec.ts:36-208`, `journeys.spec.ts:43-101` | Delivered |
| FR-03 | :63-70 | §3.1, §3.3, §6, §8.2 | 7 rows | PR-02, PR-04 (merged) | ✅ `list-tasks-by-priority.ts`, `priority-input.ts`, dispatch entry, `priority-view.tsx` | ✅ `fr-03-list-by-priority.test.ts:46,72,113,138`, `fr-03-list-by-priority.spec.ts:47-93` (`:99` vacuous, #1), `journeys.spec.ts:43,58` | Delivered |
| FR-04 | :72-82 | §3.1, §3.4, §7 | 8 rows | PR-00a, PR-03, PR-04 (merged) | ✅ `get-overdue-tasks.ts`, dispatch entry, `overdue-view.tsx` | ✅ `ordering.test.ts:20`, `fr-04-overdue.test.ts:45-134`, `fr-04-overdue.spec.ts`, `journeys.spec.ts:85,101` | Delivered |
| FR-05 | :84-91 | §14.1, §14.2, §14.4-§14.6 | 5 rows + UI | PR-00d, PR-05, PR-06 (merged) | ✅ `tag.ts`, `create-tag.ts`, `POST /api/tags`, `CreateTagForm`, `createTagAction` | ✅ `tag.test.ts:14,40`, `create-tag.test.ts:17`, `fr-05-08-tags.test.ts:46`, `tag-repository.contract.ts:17`, `fr-05-08-tags-api.spec.ts`, `fr-05-08-tags-ui.spec.ts:48` | Delivered |
| FR-06 | :93-98 | §14.2, §14.4-§14.6 | 1 row + UI | PR-00d, PR-05, PR-06 (merged) | ✅ `list-tags.ts`, `GET /api/tags`, `getTagViews`, `TagsSection` | ✅ `fr-05-08-tags.test.ts:93`, `contract.ts`, `fr-05-08-tags-api.spec.ts`, `fr-05-08-tags-ui.spec.ts:48` | Delivered |
| FR-07 | :100-108 | §14.2, §14.4-§14.6, TD-15 | 9 rows + UI | PR-00d, PR-05, PR-06 (merged) | ✅ `tag-task.ts`, `link()`, `POST /api/tags/{tagId}/tasks`, `tagTaskAction`, `TagTaskControl` | ✅ `tag-task.test.ts:17`, `fr-05-08-tags.test.ts:117`, `contract.ts:100`, `fr-05-08-tags-api.spec.ts`, `fr-05-08-tags-ui.spec.ts:76,121` | Delivered |
| FR-08 | :110-118 | §14.1, §14.4-§14.6, TD-16 | 6 rows + UI | PR-00d, PR-05, PR-04, PR-06 (merged) | ✅ `list-tasks-by-tag.ts`, `GET /api/tags/{tagId}/tasks`, `getTaskViewsByTag`, `by-tag-view.tsx` | ✅ `ordering.test.ts:113`, `list-tasks-by-tag.test.ts:17`, `fr-05-08-tags.test.ts:205`, `fr-05-08-tags-api.spec.ts`, `journeys.spec.ts:125`, `fr-05-08-tags-ui.spec.ts:76,139` | Delivered |
| NFR-01 | :126 | §3.4, TD-08, §14.3 TD-14 | ✅ | PR-00a, PR-00d, PR-03 (merged) | ✅ `Clock`, `IdGenerator`, TD-08 and TD-14 lint | ✅ `lint-rules.test.ts:23,47`, `fr-04-overdue.test.ts:110` | Delivered |
| NFR-02 | :127 | §4, §5, §8.4, §14 | ✅ | PR-00b, PR-01, PR-05 (merged) | ✅ strict schemas everywhere; malformed JSON `400`; `404`/`409` | ✅ `create-task.test.ts:59`, `fr-02-complete.test.ts:79,102`, `fr-03…test.ts:113`, `application/tag/*.test.ts`, `api-conventions.spec.ts`, `fr-02-complete.spec.ts`, `fr-05-08-tags-api.spec.ts` | Delivered |
| NFR-03 | :128 | §3.5, §14 | ✅ | PR-01 to PR-03, PR-00d, PR-05 (merged) | ✅ copies in both adapters and every use case | ✅ both contracts, `fr-03…test.ts:138`, `fr-04…test.ts:134`, `fr-05-08-tags.test.ts:93,205` | Delivered |
| NFR-04 | :129 | §3.1, §7 | ✅ | PR-00a, PR-03 (merged) | ✅ `PRIORITY_RANK`, applied in FR-04 | ✅ `ordering.test.ts:43`, `fr-04-overdue.test.ts:74`, `fr-04-overdue.spec.ts` | Delivered |
| D-01 | :164 | §3.1, §8.1 | ✅ | Delivered | ✅ `toTaskKey` (create, update, tag, links) | ✅ `task.test.ts:41`, `fr-02-complete.test.ts:68`, `fr-05-08-tags.test.ts:117`, `fr-02-complete.spec.ts`, `fr-05-08-tags-api.spec.ts` | Delivered (provisional) |
| D-02 | :165 | §3.1, §5 | ✅ | PR-01 (merged) | ✅ `completeTask` | ✅ `lifecycle.test.ts:18`, `fr-02-complete.test.ts:90`, `fr-02-complete.spec.ts` | Delivered |
| D-03 | :166 | §3.1, §7 | ✅ | PR-00a, PR-03 | ✅ `isOverdue` | ✅ `ordering.test.ts:20`, `fr-04-overdue.test.ts:45`, `fr-04-overdue.spec.ts` | Delivered |
| D-04 | :167 | §3.1, §6 | ✅ | PR-00a, PR-02 | ✅ comparators | ✅ `ordering.test.ts:62,90`, `fr-03…test.ts:72`, `fr-04…test.ts:87`, `fr-03…spec.ts` | Delivered |
| D-05 | :168 | §4, §6 | ✅ | Delivered; PR-02 | ✅ one schema, `priority-input.ts` | ✅ `create-task.test.ts:27`, `fr-03…test.ts:113`, `fr-03…spec.ts:64,93` | Delivered |
| D-06 | :169 | §4 | ✅ | Delivered | ✅ | ✅ `create-task.test.ts:27` | Delivered |
| D-07 | :170 | §4 | ✅ | Delivered | ✅ | ✅ `task.test.ts:15` | Delivered |
| D-08 | :171 | §8.3 TD-07 | ✅ | Delivered (PR-00b) | ✅ Problem Details, `ActionResult` | ✅ `api-conventions.spec.ts`, `fr-01-create.spec.ts:55` | Delivered |
| D-09 | :172 | §1, §5-§7, §14.4 | n/a | n/a | ✅ `ctx` on every use case | n/a | Delivered |
| D-10 | :173 | §3.1, §7 | ✅ | PR-00a, PR-03 | ✅ `compareByTitleKey` | ✅ `ordering.test.ts:90`, `fr-04-overdue.test.ts:98` | Delivered (provisional) |
| D-11 | :174 | §8, §8.1 TD-05 | ✅ | PR-00b, PR-01, PR-05 (merged) | ✅ PATCH and tag routes carry bodies | ✅ `fr-02-complete.spec.ts`, `api-conventions.spec.ts` | Delivered |
| D-12 | :175 | §14, §14.1, §14.2 | 3 rows | PR-00d, PR-05, PR-06 (merged) | ✅ `createTag`, `toTagKey`, link records, UI message | ✅ `tag.test.ts:14,40`, `fr-05-08-tags.test.ts:46`, `contract.ts`, `fr-05-08-tags-api.spec.ts`, `fr-05-08-tags-ui.spec.ts:48` | Delivered |
| D-13 | :176 | §14 (openapi `Tag.name`), R-10 | 1 row | PR-05 (merged) | ✅ no length check | ✅ `tag.test.ts`, `fr-05-08-tags.test.ts:46` | Delivered (UI limit undocumented in ARCHITECTURE, #7) |
| D-14 | :177 | §14.4 | 2 rows | PR-05, PR-06 (merged) | ✅ strict create schema; any status taggable, in the API and the UI | ✅ `fr-05-08-tags.test.ts:117`, `fr-05-08-tags-api.spec.ts`, `fr-05-08-tags-ui.spec.ts:76` | Delivered |
| D-15 | :178 | §14 intro | 1 row | PR-04 (merged) | ✅ by construction (no untag path anywhere) | ✅ `journeys.spec.ts:125` | Delivered |
| D-16 | :179 | §14.1, §14.4 | 1 row | PR-00d, PR-05, PR-04 (merged) | ✅ `STATUS_RANK`, `compareByStatusPendingFirst` | ✅ `ordering.test.ts:113`, `fr-05-08-tags.test.ts:205`, `journeys.spec.ts:125`, `fr-05-08-tags-ui.spec.ts:76` | Delivered |
| D-17 | :180 | §13, §14 intro, §14.5 | (query-parameter `400` row) | §6 | ✅ only four operations; tag GETs reject query parameters; no rename, delete, untag, tag filter, tagging at create or combined query in either entry point | ✅ `fr-05-08-tags-api.spec.ts` (query parameters, D-14 `tags` field) | Delivered (mostly exclusions) |
| Entry points | :131-138 | §8, §9, §14.5, §14.6 | ✅ | PR-00b, PR-00c, PR-01 to PR-06 (merged) | UI: create, complete, all / priority / overdue / tag views, Tags section, row tag control. API: all 7 operations. | ✅ `entry-points.spec.ts`, `fr-05-08-tags-ui.spec.ts`, the e2e files above | Delivered |

**Backward trace:** every module, route, component, port method, spec section and slice traces to an FR, NFR, D, TD, entry point or ADR.
- **New since r4:**
  - `priority-input.ts` traces to D-05;
  - `http/create.ts` to FR-01 and §8.5;
  - `process-wide-store.test.ts` to §14.7;
  - `presentation/tag/{actions,queries}.ts` and `components/*` to FR-05 to FR-08 and TD-17;
  - `by-tag-view.tsx` to FR-08, TD-09 and TD-17;
  - `journeys.spec.ts` to the §10.3 cross-feature rows.
- **Small UI additions** stay within the §9.2 and §14.6 rules: `aria-expanded` and `aria-controls` on the row control, and the Tags section's "No tags yet." empty copy.
- **Out of scope:** the code stays inside the brief's Out-of-scope list and D-17 in both entry points. There's no edit, reopen, rename or delete; no untag or tag attributes; no tag-list filtering; no tagging at create; no combined queries; no single-resource `GET`; and rows don't show tags (OQ-09 default).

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
| TD-17 | deferred+default (A), built (ADR-030) | PR-06 (merged); sign-off pending |
| OQ-01 | deferred+default (provisional D-01) | none; pinned tests in PR-00a and PR-00d (R-4, R-7) |
| OQ-02 | deferred+default (allowed) | PR-03 (merged); "reject" means rework (roadmap §2, R-1, CLAUDE.md:73); the §7 stop-condition example is stale (#4) |
| OQ-03 | deferred+default (title A-Z, D-10) | PR-03 (merged) |
| OQ-04 | deferred+default (no limit; `431` pinned) | PR-01 (merged) |
| OQ-05 | deferred+default (accepted limitation; pinned by `fr-02-complete.spec.ts`) | PR-01 (merged) |
| OQ-06 | deferred+default (reject, `409`) | PR-05, PR-06 (merged) |
| OQ-07 | deferred+default (D-04 order) | PR-05 (merged) |
| OQ-08 | deferred+default (`404`; UI message) | PR-05, PR-06 (merged) |
| OQ-09 | deferred+default (not shown) | PR-06 (merged); the "show" consequence still says re-plan (#4) |

No gate is unowned. The product owner decides, with the peer engineers. Eight TDs and all nine OQs now run on built defaults. Any sign-off that picks a different option means reworking merged code, and roadmap §2, R-1 and CLAUDE.md say so for every gate except OQ-09 (#4).

## Checks run

- `pnpm check`: **passed.** Lint and typecheck are clean; 16 test files, 179 tests.
- e2e: not run here, per the skill and the brief. The orchestrator ran the full suite on merged `main`: 49 passed.
- `.claude/settings.json`: no e2e allow rules for 3105, 3106 or 3113. This is the product owner's call and isn't counted.
- `bootstrap/` was not read and was excluded from every search.
- **Not counted:**
  - WORKPLAN step 5 (`:14`) lists reports up to r4. Add r5 when this report is filed.
  - WORKPLAN step 3 asks for a `claude-md-stress-tester` re-run whenever CLAUDE.md or the spec changes. Both changed in this doc-sync (state lines only), so a re-run is optional.

**Fix first:** one small final PR for #1, #2 and #3: tests and comments only, with no behaviour change, re-tagging the 9 Wave 2 tests and replacing the dead `fr-03` assertion. Then one doc sweep for #4 to #7: roadmap §2 and §7 wording, ARCHITECTURE's tag-read description and Known limitations, and the single accessible-name list.
