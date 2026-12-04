# Drift check: 2026-12-04 (r3, Wave 0 doc-sync and tags on paper)

Scope: branch `docs/tags-and-wave0-sync` @ `007da62` (Wave 0, PR-00a/b/c, merged on `main`; this branch adds the Wave 0 doc-sync and the tags spec). The working tree is clean apart from the untracked `.claude/worktrees/`. · **Verdict: DRIFT FOUND (0 Missed, 0 Overbuilt, 13 Strayed)**

Read-only audit following `.claude/skills/drift-check/SKILL.md`. There are no High findings: 1 is Med and 12 are Low.

- **Not counted:** the tags code (FR-05 to FR-08, PR-00d, PR-05, PR-06) and FR-02 to FR-04 (PR-01 to PR-04) don't exist yet. That is expected: every missing path in the docs is a "(new)" file in a roadmap slice.
- **Recorded, not drift:** `.claude/settings.json` has no e2e allow rules for ports 3113 (PR-00d), 3105 (PR-05) or 3106 (PR-06). Roadmap §7 (`DELIVERY-ROADMAP.md:455`) says so and gives the job to the product owner, before Wave 0b. All the other §7 ports (3100 to 3104, 3110 to 3112) have both rules.
- **Earlier report today:** `drift-check-2026-12-04-r2.md`. Its open findings #3 to #17 were re-verified one by one (see Dispositions). 8 are fixed and 7 are still open; 2 of the 7 are only partly fixed. The open ones reappear below.
- **Stop rule:** roadmap §7 (`:463`) stops delivery on any Missed or Strayed finding, so these must be fixed or logged before Wave 0b starts (§4 step 5).

## Dispositions of this report's findings (orchestrator, same branch)

Applied in the same docs PR, before Wave 0b. The spec review of the tags section (spec-reviewer, 13 findings, none needing a product decision) was applied in the same pass: see the TECH-SPEC v0.3 changelog.

| r3 # | Disposition |
|---|---|
| 1 | **Fixed.** The roadmap §7 brief template now asks the slice to push and open a PR. CLAUDE.md and `slice-builder` say "unless your brief asks" and to stop and report if the step is denied. **For the product owner:** `git push` is an `ask` rule and `gh pr create` isn't allowlisted, so an unattended slice still stops at that step until you approve the prompt or allow it in `settings.json`. |
| 2 | **Fixed.** `WORKPLAN.md` statuses and phase line updated. |
| 3 | **Fixed.** The spec cites OQ-05 as a brief question (§2, §8.1, R-2). |
| 4 | **Fixed.** Spec §10.1: `@new` and `@regression` are E2E-only. |
| 5 | **Fixed.** CLAUDE.md says its AGENTS.md commit rule overrides AGENTS.md's advice. |
| 6 | **Logged, partly addressed.** The PR-00d card requires new tests to use the `is*` guards or `code`. The remaining class-identity assertions are in code: `task.test.ts` (no slice owns it in Wave 1, so it waits for doc-sync or a cleanup PR), and the task contract file (PR-01 owns it in Wave 1 and can switch them while there). |
| 7 | **Fixed.** CLAUDE.md's out-of-scope list includes "UI or API features beyond the thin entry points" and "concurrent access". |
| 8 | **Fixed.** A note in the stress-test report says its rule numbers refer to the pre-merge draft. |
| 9 | **Fixed.** The stale "Sort by index" sentence is removed from CLAUDE.md. |
| 10 | **Fixed.** Spec §4, §9.3 and §11 describe pre-Wave-0 code in the past tense; §11 says "one entry plus its imports". |
| 11 | **Fixed.** CLAUDE.md says `presentation/<feature>/http/`. |
| 12 | **Fixed.** Spec §14.6: the tag view component renders the picker; the view selector only links to `?view=tag`. |
| 13 | **Fixed.** Roadmap §2: if OQ-09 is decided "show", re-plan PR-05 and PR-06 first. |

## Dispositions (r2 #3 to #17)

| r2 # | Disposition | Evidence |
|---|---|---|
| 3 | **Still open** (now more stale), r3 #2 | `WORKPLAN.md` is unchanged on this branch. It still says brief v0.2, spec v0.2, roadmap v0.1 "7 slices in 3 waves", drift check "all fixed", `CLAUDE.md ✅ (draft)`, and "Next: build day (roadmap Wave 0)". |
| 4 | **Fixed** | Roadmap header: v0.2 from TECH-SPEC v0.3 and BRIEF v0.4 (`:3`), with a matching changelog entry (`:473`). Spec header v0.3, with a changelog entry (`:624`). |
| 5 | **Still open**, r3 #3 | Roadmap `:56` is fixed. The spec still calls OQ-05 "proposed" or says to "raise" it (`TECH-SPEC.md:67`, `:261`, `:478`). |
| 6 | **Fixed** | ADR-013 "Why" is in the past tense: "The product owner's original CLAUDE.md allowed a single service; the merged CLAUDE.md adopts this ADR" (`ARCHITECTURE.md:228`). |
| 7 | **Fixed** | The `src/composition/**` boundary passes `FRAMEWORKS` (`eslint.config.mjs:85-90`). `lint-rules.test.ts:47-55` proves it for `next/cache` and `react`. |
| 8 | **Partly fixed; still open**, r3 #4 | The roadmap half is fixed: PR-04 re-tags "across those e2e files only" (`:318`). Spec §10.1 (`:371-372`) still doesn't say that `@new` and `@regression` apply to e2e only. |
| 9 | **Fixed** | Roadmap `:7` explains the Vitest notation. The PR-00d card uses `describe("…")` titles (`:174-177`). |
| 10 | **Fixed** | Roadmap §4 uses `E2E_PORT=3100 pnpm test:e2e` (`:361`). The optional part wasn't done: the unprefixed `pnpm test:e2e` and `pnpm exec playwright test *` allow rules remain (`settings.json:14-15`, `:18`). With `reuseExistingServer: false`, a run that forgets the prefix fails fast. |
| 11 | **Still open**, r3 #5 | `CLAUDE.md:86` still says to leave AGENTS.md out of the commit, but doesn't say this overrides `AGENTS.md:7`. |
| 12 | **Partly fixed; still open**, r3 #6 | `create-task.test.ts` now uses `isValidationError` (`:2`, `:23`, `:40`). `task.test.ts:13` and `:19` still use `toThrow(ValidationError)`. `task-repository.contract.ts:37` still uses `toBeInstanceOf(ConflictError)`. |
| 13 | **Fixed** | `e2e/fr-01-create.spec.ts:46-50` reloads the page and filters the API list for a blank title instead of counting rows. |
| 14 | **Fixed** | ADR-009 is amended (2026-12-04). It now lists input-boundary, wired-use-case and lint-rule tests, plus the `@new` and `@regression` e2e tags (`ARCHITECTURE.md:224`). |
| 15 | **Still open**, r3 #7 | `CLAUDE.md:68` still leaves out "UI or API features beyond the thin entry points" (`BRIEF.md:147`) and "concurrent access" (`BRIEF.md:149`). |
| 16 | **Fixed** | `README.md:10` is `pnpm install --frozen-lockfile`. |
| 17 | **Still open**, r3 #8 | `claude-md-stress-test-2026-12-04.md` still cites "rule 10", "rule 9", "DoD" and so on, with no note that these refer to the pre-merge draft. |

## Findings

| # | Type | Severity | Where | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Strayed | Med | `DELIVERY-ROADMAP.md:460`, `:451` ↔ `CLAUDE.md:101`, `.claude/agents/slice-builder.md:30`, `.claude/settings.json:65` | **The delivery-through-PRs step contradicts the agent instructions (new).** Roadmap §7 says that when its checks pass, "each slice pushes `slice/pr-XX` and opens a GitHub PR against `main`". CLAUDE.md and slice-builder both say "Don't push or open a PR unless asked", and the §7 brief template (`:451`) doesn't ask. `git push *` is an `ask` rule, and `gh` isn't allowed at all. An unattended slice agent either stops without opening a PR or stalls on a prompt. | Pick one rule. For example, add "then push `slice/pr-XX` and open a PR against `main` (no auto-merge, no reviewers)" to the §7 brief template, so CLAUDE.md's "unless asked" applies. Or point CLAUDE.md `:101` and slice-builder `:30` at roadmap §7. The product owner decides whether to allow `git push origin slice/*` and `gh pr create` in settings. |
| 2 | Strayed | Low | `WORKPLAN.md:3`, `:10`, `:11`, `:13`, `:14`, `:32` | r2 #3, still open, and now further behind. The statuses say brief v0.2 (now v0.4, with OQ-05 registered and OQ-06 to OQ-09 added), spec v0.2 (now v0.3; nine TDs signed off), roadmap v0.1 "7 slices in 3 waves" (now v0.2, 10 slices in 4 waves), drift "all fixed", `CLAUDE.md ✅ (draft)`, and "Next: build day (roadmap Wave 0)", although Wave 0 is merged. | Update the five cells and the phase line. Add r2 and r3 to step 5. |
| 3 | Strayed | Low | `TECH-SPEC.md:67`, `:261`, `:478` ↔ `BRIEF.md:200` | r2 #5, still open. OQ-05 is registered in the brief, but the spec still says "Proposed as a new open question", "Raise **OQ-05**" and "the proposed OQ-05". | Reword to "OQ-05 (brief)". |
| 4 | Strayed | Low | `TECH-SPEC.md:371-372` ↔ `CLAUDE.md:94`, `ARCHITECTURE.md:175` | r2 #8, roadmap half fixed. Spec §10.1 still says "tests for shipped behaviour are tagged `@regression`" without limiting this to e2e tests. CLAUDE.md and ARCHITECTURE say e2e only. | Spec §10.1: "E2E tests for shipped behaviour …". |
| 5 | Strayed | Low | `CLAUDE.md:86` ↔ `AGENTS.md:7` | r2 #11, still open. The generated AGENTS.md says committing it "keeps the tree clean"; CLAUDE.md says to leave it out. | Add to CLAUDE.md: "this overrides AGENTS.md's advice". Don't edit AGENTS.md (it is regenerated). |
| 6 | Strayed | Low | `task.test.ts:13`, `:19`; `task-repository.contract.ts:37` ↔ `CLAUDE.md:57` | r2 #12, partly fixed. Three class-identity assertions remain. PR-00d writes `tag-repository.contract.ts` next to this contract and is likely to copy the `toBeInstanceOf` pattern. | Switch them to `is*` guards or `code` checks. The contract file belongs to PR-01 and `task.test.ts` to no slice, so add a note to the PR-00d card for the new contract. Or narrow the CLAUDE.md rule to app code. |
| 7 | Strayed | Low | `CLAUDE.md:68` ↔ `BRIEF.md:147`, `:149` | r2 #15, still open. The out-of-scope paraphrase leaves out "UI or API features beyond the thin entry points" and "concurrent access". | Add both. |
| 8 | Strayed | Low | `claude-md-stress-test-2026-12-04.md:19-39` | r2 #17, still open. The dispositions cite rule numbers and "DoD" from the pre-merge draft. This is a historical record. | Add a one-line note that the table refers to the pre-merge draft. |
| 9 | Strayed | Low | `CLAUDE.md:56` ↔ `src/domain/task/task.ts:8-12` | **New.** "The 'Sort by index' comment in `task.ts` is stale until PR-00a." PR-00a has merged and replaced that comment with the TD-01 one. The sentence is now stale itself. | Delete the sentence. |
| 10 | Strayed | Low | `TECH-SPEC.md:169`, `:356`, `:443-448`, `:458` ↔ `TECH-SPEC.md:23` (§1), `src/` | **New.** Several passages still describe the code before Wave 0 as current, although §1 says the spec reflects the merged Wave 0:<br>- §4: "Today Zod silently drops them, so `POST {…, "extra": 1}` returns 201";<br>- §9.3: "Today `TasksPanel` calls `toLocaleString()`" (`TasksPanel` was removed in PR-00c);<br>- §11: the foundation change is written as future work;<br>- §11 table: "Each FR adds one line" to `container.ts` (now one entry plus its imports, and four entries for PR-05). | Put these in the past tense or mark them "done in Wave 0 (PR-00a/b/c)". In the §11 row, write "one entry plus its imports (roadmap §5)". |
| 11 | Strayed | Low | `CLAUDE.md:43` ↔ `TECH-SPEC.md:581`, `DELIVERY-ROADMAP.md:285` | **New.** CLAUDE.md says HTTP-only parsing "lives in `presentation/task/http/`". For tags, the spec and the PR-05 card put it in `presentation/tag/http/`. The card wins for a slice agent, but an interactive session reading only CLAUDE.md would put `tagId` decoding in the wrong folder. | "… lives in `presentation/<feature>/http/` (`task/` or `tag/`)". |
| 12 | Strayed | Low | `TECH-SPEC.md:609` ↔ `DELIVERY-ROADMAP.md:341`, `:398` | **New.** Spec §14.6 says "the view selector shows a tag picker". The PR-06 card puts the picker in `views/tag-view.tsx`, and `view-selector.tsx` isn't owned by PR-06 or any other slice after PR-00c. A literal implementer of the spec would edit a file it doesn't own. | Spec: "the tag view shows a tag picker" (as the priority view does in §6). Or add `view-selector.tsx` to PR-06's Owns. |
| 13 | Strayed | Low | `DELIVERY-ROADMAP.md:66` ↔ `BRIEF.md:204`; `openapi.yaml:203-214`; `src/presentation/task/task-view.ts` | **New.** OQ-09's alternative ("show each task's tags …, which changes the task response in the API") would change `TaskView` and the openapi `Task` schema (`additionalProperties: false`), and so every task response. Roadmap §2 gates only PR-06, with no consequence for "show". No slice owns `task-view.ts`. | In §2, add "If decided 'show', re-plan PR-05 and PR-06 (`task-view.ts`, the openapi `Task` schema, doc-sync)", as the OQ-02 row does. |

**Checks requested for this run:**
- **Doc-sync of Wave 0: consistent with the code.**
  - **ADRs:** ADR-014 to ADR-022 map one-to-one onto TD-01, TD-02 and TD-06 to TD-12 (the spec §2 status column and the roadmap §2 rows agree).
  - **Directory map:** matches `src/` file for file. Only test files are left out.
  - **Request flow:** matches `page.tsx` → `TasksSection` → `resolveView` → `all-view.tsx` → `getTaskViews()`, plus the POST and GET handlers.
  - **Error table:** matches `presentation/shared/errors.ts`. A malformed JSON body gives `{}` fieldErrors, so `errors` is omitted.
  - **Layer table:** matches `eslint.config.mjs`.
- **Tags on paper: traced end to end.**
  - FR-05 to FR-08 and D-12 to D-17 each have a spec section (§14), matrix rows (§10.3), a slice and §6 coverage.
  - **Paths and responses:** openapi 0.2.0-draft `/api/tags` and `/api/tags/{tagId}/tasks` match the paths, methods, codes and schemas in spec §14.5.
  - **Ownership:** the §5 matrix matches every PR-00d, PR-05 and PR-06 Owns list, and no two slices in one wave share a file except declared append-only files.
  - **Dependencies:** they agree with the mermaid graph.
- **Stale references:** apart from #9, none. Every named agent, skill, template and existing file exists. Every missing path is a planned "(new)" file.
- **ID inventory:**
  - **Sets:** FR-01..08, NFR-01..04, D-01..17, OQ-01..09, TD-01..17, R-1..9, ADR-001..022, and PR-00a/b/c/d plus PR-01..06.
  - **Orphans:** none. No reference to an ID that isn't defined.

## Traceability chain

| ID | Brief | Spec § | Matrix | Roadmap | Code | Tagged test | Status |
|---|---|---|---|---|---|---|---|
| FR-01 | :47-53 | §4 | ✅ | Delivered (step 1, PR-00b) | ✅ incl. §4 deltas | ✅ `task.test.ts:5`, `create-task.test.ts:27,59`, `contract.ts:15`, `fr-01-create.spec.ts:21,35,55`, `api-conventions.spec.ts:27,39` | Delivered |
| FR-02 | :55-61 | §3.2, §5, §8.1 | 9 rows | PR-01 | planned | – | Planned |
| FR-03 | :63-70 | §3.1, §3.3, §6, §8.2 | 7 rows | PR-02, PR-04 (TD-06 part delivered, PR-00b) | dispatch skeleton ✅; use case planned | ✅ `api-conventions.spec.ts:51` (TD-06 only) | Partial |
| FR-04 | :72-82 | §3.1, §3.4, §7 | 7 rows | PR-00a (rules), PR-03, PR-04 | `isOverdue` and comparators ✅; use case planned | ✅ `ordering.test.ts:18` (D-03) | Partial (e2e gated by OQ-02) |
| FR-05 | :84-91 | §14.1, §14.2, §14.4, §14.5 | 4 rows + UI | PR-00d, PR-05, PR-06 | planned | – | Planned |
| FR-06 | :93-98 | §14.2, §14.4, §14.5 | 1 row + UI | PR-00d, PR-05, PR-06 | planned | – | Planned |
| FR-07 | :100-108 | §14.2, §14.4, §14.5 TD-15 | 7 rows + UI | PR-00d, PR-05, PR-06 | planned | – | Planned |
| FR-08 | :110-118 | §14.1, §14.4, §14.5 TD-16 | 6 rows + UI | PR-00d, PR-05, PR-04 (D-15), PR-06 | planned | – | Planned |
| NFR-01 | :126 | §3.4, TD-08, §14.3 TD-14 | ✅ (clock + ids) | Delivered (PR-00a); PR-00d (ids); PR-03 | `Clock` wired; TD-08 lint ✅; TD-14 lint planned | ✅ `lint-rules.test.ts:23` | Partial |
| NFR-02 | :127 | §4, §5, §8.4, §14 | ✅ | PR-00b (delivered), PR-01, PR-05 | Strict input, malformed JSON, 409 ✅ | ✅ `create-task.test.ts:59`, `contract.ts:15`, `api-conventions.spec.ts:15,27,51`, `fr-01-create.spec.ts:35` | Partial |
| NFR-03 | :128 | §3.5, §14 | ✅ | PR-02, PR-03, PR-00d, PR-05 | Repository copies ✅ | ✅ `contract.ts:41` | Partial |
| NFR-04 | :129 | §3.1, §7 | ✅ | PR-00a (delivered), PR-03 | `PRIORITY_RANK` ✅ | ✅ `ordering.test.ts:41` | Partial (applied in FR-04) |
| D-01 | :164 | §3.1, §8.1 | ✅ | Delivered; PR-01, PR-05 | ✅ `toTaskKey` | ✅ `task.test.ts:31`, `fr-01-create.spec.ts:55` | Delivered (provisional) |
| D-02 | :165 | §3.1, §5 | ✅ | PR-01 | planned | – | Planned |
| D-03 | :166 | §3.1, §7 | ✅ | PR-00a | ✅ `isOverdue` | ✅ `ordering.test.ts:18` | Delivered (rule) |
| D-04 | :167 | §3.1, §6 | ✅ | PR-00a, PR-02 | ✅ comparators | ✅ `ordering.test.ts:60,88` | Delivered (rule) |
| D-05 | :168 | §4, §6 | ✅ | Delivered; PR-02 | ✅ | ✅ `create-task.test.ts:27` | Delivered |
| D-06 | :169 | §4 | ✅ | Delivered | ✅ | ✅ `create-task.test.ts:27` | Delivered |
| D-07 | :170 | §4 | ✅ | Delivered | ✅ | ✅ `task.test.ts:5` | Delivered |
| D-08 | :171 | §8.3 TD-07 | ✅ | Delivered (PR-00b) | ✅ Problem Details | ✅ `api-conventions.spec.ts:15`, `fr-01-create.spec.ts:55` | Delivered |
| D-09 | :172 | §1, §5-§7, §14.4 | n/a | n/a | ✅ `ctx` on every use case | n/a | Delivered |
| D-10 | :173 | §3.1, §7 | ✅ | PR-00a, PR-03 | ✅ `compareByTitleKey` | ✅ `ordering.test.ts:88` | Delivered (rule, provisional) |
| D-11 | :174 | §8, §8.1 TD-05 | ✅ | Delivered (POST, errors); PR-01, PR-05 | Partial | ✅ `api-conventions.spec.ts:71` | Partial |
| D-12 | :175 | §14, §14.1, §14.2 | 3 rows | PR-00d, PR-05, PR-06 | planned | – | Planned |
| D-13 | :176 | §14 (openapi `Tag.name`) | 1 row | PR-05 | planned | – | Planned |
| D-14 | :177 | §14.4 | 1 row | PR-05 | planned (FR-01 strict schema already rejects tags at create) | – | Planned |
| D-15 | :178 | §14 intro | 1 row | PR-04 | planned | – | Planned |
| D-16 | :179 | §14.1, §14.4 | 1 row | PR-00d, PR-05 | planned | – | Planned |
| D-17 | :180 | §13, §14 intro, §14.5 | (query-parameter `400` row) | §6 | planned | – | Planned (mostly exclusions) |
| Entry points | :131-138 | §8, §9, §14.5, §14.6 | ✅ | PR-00b, PR-00c (delivered); PR-05, PR-06 | UI + `GET`/`POST /api/tasks`; TD-11 defect fixed | ✅ `entry-points.spec.ts:22,43,67` | Partial |

**Backward trace:** every module, spec section and slice traces to an FR, NFR, D, TD, entry point or ADR.
- `list-tasks.ts` traces to the entry point.
- `lint-rules.test.ts` "ADR-002" traces to ADR-002 and ADR-009.
- The tag spec stays inside D-17 and the brief's Out-of-scope list: no rename, delete or untag, no tag attributes, no list filtering, no tagging at create, no combined queries.

**No Overbuilt findings.**

## Gates

| TD/OQ | State | Gates |
|---|---|---|
| TD-01, TD-02, TD-08, TD-10 | decided (ADR-014, 015, 018, 020) | PR-00a (merged) |
| TD-06, TD-07, TD-12 | decided (ADR-016, 017, 022) | PR-00b (merged) |
| TD-09, TD-11 | decided (ADR-019, 021) | PR-00c (merged) |
| TD-13, TD-14 | deferred+default (C, B) | PR-00d |
| TD-03, TD-05 | deferred+default (B, B) | PR-01 |
| TD-04 | deferred+default (A) | PR-02, PR-03, PR-05 |
| TD-15, TD-16 | deferred+default (A, A) | PR-05 |
| TD-17 | deferred+default (A) | PR-06 |
| OQ-01 | deferred+default (provisional D-01) | none; pinned tests in PR-00a and PR-00d (R-4, R-7) |
| OQ-02 | deferred+default (allowed) | PR-03 e2e; "reject" means re-plan PR-03 |
| OQ-03 | deferred+default (title A-Z, D-10) | PR-03 |
| OQ-04 | deferred+default (no limit; `431` documented) | PR-01 |
| OQ-05 | deferred+default (accepted limitation); still "proposed" in the spec (#3) | PR-01 |
| OQ-06 | deferred+default (reject, `409`) | PR-05 |
| OQ-07 | deferred+default (D-04 order) | PR-05 |
| OQ-08 | deferred+default (`404`) | PR-05 |
| OQ-09 | deferred+default (not shown); the "show" consequence isn't stated (#13) | PR-06 |

No gate is unowned. The product owner decides, with the peer engineers.

## Checks run

- `pnpm check`: **passed.** Lint and typecheck are clean; 5 test files, 48 tests.
- e2e: not run, per the skill.
- `.claude/settings.json`: no e2e allow rules for 3113, 3105 or 3106 yet. This is intentional (roadmap §7 gives it to the product owner) and isn't counted.
- `bootstrap/` was not read and was excluded from every search.
- **Planned, not drift:**
  - the tag domain, port, adapter, contract, `IdGenerator` and TD-14 lint (PR-00d);
  - the tag use cases, `presentation/tag/http/` and `app/api/tags/**` (PR-05);
  - the tags UI (PR-06);
  - PATCH and `lifecycle.ts` (PR-01);
  - the FR-03 and FR-04 use cases and views (PR-02, PR-03);
  - Wave 0 e2e tests still tagged `@new` (re-tagged in PR-04).

**Fix first:** #1 (push/PR rule) before any slice runs unattended. Then one sweep for #2, #3, #9 and #10 (status and stale wording), and #6's note on the PR-00d card before Wave 0b starts.
