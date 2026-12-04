# Drift check: 2026-12-04 (re-run after 43fb5a4)

Scope: `main` @ `43fb5a4`, clean working tree · **Verdict: DRIFT FOUND (1 Missed, 0 Overbuilt, 16 Strayed)**

Read-only audit following `.claude/skills/drift-check/SKILL.md`. There are no High findings: 2 are Med and 15 are Low.

- **Not counted:** FR-02 to FR-04, PR-00a/b/c and the files they create don't exist yet. That is expected: every missing path in the docs is a "(new)" file in a roadmap slice.
- **Earlier report today:** `drift-check-2026-12-04.md` was re-verified item by item. 20 of its 23 "Fixed" dispositions hold. Three (#2, #5, #9) are only partly fixed, and they reappear below as #7, #1 and #3.

**Status:** #1 and #2 are fixed (see Dispositions). The rest are reported, not fixed: fixes are a separate, explicit step (skill rule).

## Dispositions

| # | Disposition |
|---|---|
| 1 | **Fixed** at the product owner's request.<br>- D-11 is cited in spec §8 conventions and TD-05, and in the openapi description.<br>- New §10.3 row: "FR-02 / D-11 PATCH with no body → 400", added to the PR-01 card (Delivers and Tests).<br>- Roadmap §6 has a D-11 row.<br>- The spec header cites BRIEF v0.3, D-01 to D-11.<br>- Spec bumped to v0.2.2, roadmap to v0.1.2 (this also fixes the header half of #4). |
| 2 | **Fixed** at the product owner's request. An append-only entry may add the import lines it needs; existing lines are never edited or reordered. Updated in CLAUDE.md, slice-builder, the `pr-roadmap` skill, the PR-01/02/03 cards, the §5 legend, merge guidance, the slice template and the PR template. |
| 3–17 | Open. |

## Findings

| # | Type | Severity | Where | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Missed | Med | `BRIEF.md:118` ↔ `TECH-SPEC.md:7`, `:221-226`, `:238`; `openapi.yaml:10-12`; `DELIVERY-ROADMAP.md:324` | **D-11 has no traceability chain.** Nothing outside the brief cites it: no spec section, matrix row, roadmap slice or test. The spec header still says "BRIEF v0.2 … D-01 to D-10". TD-05 cites "Your REST requirement". Roadmap coverage says "D-01 to D-10". | Cite D-11 in spec §8 and TD-05, in the openapi description and in roadmap §6. Update spec `:7` to BRIEF v0.3, D-01 to D-11. |
| 2 | Strayed | Med | `CLAUDE.md:83`, `:79` ↔ `DELIVERY-ROADMAP.md:169`, `:194-198`, `:224`; `src/composition/container.ts:1-2`, `:26-27` | The rule allows "one appended entry in each file … never edit existing lines". But each Wave 1 registration also needs an `import` line (`container.ts`, `views.ts`, probably `query.ts`). A literal slice agent would stop in all three Wave 1 slices. | Write "one appended entry per file, plus the import(s) it needs" in CLAUDE.md:83, the PR-01/02/03 cards and `pr-roadmap` skill step 4. |
| 3 | Strayed | Low | `WORKPLAN.md:10`, `:11`, `:13`, `:14`, `:32` | Statuses lag reality: brief v0.2 (now v0.3); OQ-05 "proposed" (registered); spec v0.2 (now v0.2.1); roadmap v0.1 (now v0.1.1); drift check "all fixed" (three partial); `CLAUDE.md ✅ (draft)` (now merged). | Update the five cells and add this re-run to step 5. |
| 4 | Strayed | Low | `DELIVERY-ROADMAP.md:3` ↔ `:352`; `TECH-SPEC.md:8` ↔ `:458-466` | The roadmap header says v0.1 from spec v0.2 and brief v0.2; its changelog has v0.1.1. The spec header changed in 43fb5a4 (ADR-013) with no changelog entry. | Bump the roadmap header. Add a spec changelog note or bump to v0.2.2. |
| 5 | Strayed | Low | `TECH-SPEC.md:57`, `:251`, `:444`; `DELIVERY-ROADMAP.md:44` ↔ `BRIEF.md:138` | OQ-05 is registered in BRIEF v0.3 but still called "proposed". | Reword to "OQ-05 (brief)". |
| 6 | Strayed | Low | `ARCHITECTURE.md:217` ↔ `CLAUDE.md:43` | ADR-013's "Why" says the owner's CLAUDE.md "allows a single service". The merged CLAUDE.md now says the opposite. | Past tense: "The original version allowed …; the merged version adopts this ADR". |
| 7 | Strayed | Low | `eslint.config.mjs:66-71` ↔ `ARCHITECTURE.md:49`, `:52` | Prior #2 is partly fixed: the `composition/` boundary doesn't ban `FRAMEWORKS`. "Framework-agnostic" is true today but not enforced. | Pass `FRAMEWORKS` to `boundary()` for `src/composition/**` (PR-00a owns the lint config). |
| 8 | Strayed | Low | `TECH-SPEC.md:362`; `DELIVERY-ROADMAP.md:247` ↔ `CLAUDE.md:91`, `ARCHITECTURE.md:164` | `@new` and `@regression` are e2e-only in CLAUDE.md and ARCHITECTURE. Spec §10.1 doesn't say which test level they apply to, and PR-04 re-tags "across all test files", which could touch Vitest files it doesn't own. | Spec §10.1: "E2E tests …". Roadmap: "across all e2e files". |
| 9 | Strayed | Low | `DELIVERY-ROADMAP.md:78-81`, `:114` ↔ `CLAUDE.md:90-91` | Unit-level tests on the cards use Playwright tag notation (`@FR-04 @D-03`). CLAUDE.md requires a Vitest `describe` title instead. | Write the card tags as `describe("FR-04 / D-03: …")`, or add a note that `@ID` means "describe title" for Vitest. |
| 10 | Strayed | Low | `DELIVERY-ROADMAP.md:259`, `:341`; `.claude/settings.json` ↔ `CLAUDE.md:31` | The orchestrator steps use a bare `pnpm test:e2e`. Unprefixed e2e allow rules remain, so a slice agent that forgets the prefix takes port 3100. `reuseExistingServer: false` limits the impact: the run fails fast instead of testing the wrong code. | Roadmap: `E2E_PORT=3100 pnpm test:e2e`. Optionally drop the unprefixed e2e allow rules. |
| 11 | Strayed | Low | `AGENTS.md:7` ↔ `CLAUDE.md:83` | The generated AGENTS.md says to commit it; CLAUDE.md says to leave it out. | Add to CLAUDE.md: "this overrides AGENTS.md's advice". Don't edit AGENTS.md (it is regenerated). |
| 12 | Strayed | Low | `task.test.ts:13`, `:19`; `create-task.test.ts:21`, `:25`; `task-repository.contract.ts:37` ↔ `CLAUDE.md:55` | Tests assert `toThrow(ValidationError)` and `toBeInstanceOf(ConflictError)`, which are class-identity checks. CLAUDE.md says "never `instanceof`". | Narrow the rule to app code, or switch the assertions to `is*` guards or `code` checks (PR-00b, PR-01). |
| 13 | Strayed | Low | `e2e/tasks.spec.ts:31-41` ↔ `TECH-SPEC.md:364`, `CLAUDE.md:92` | The blank-title test counts every list item, which is the whole-list assertion the conventions forbid. It also never reloads, so it doesn't check that nothing was stored. | In PR-00b's split, assert that the specific row is absent after a reload, or rename the test. |
| 14 | Strayed | Low | `ARCHITECTURE.md:213` (ADR-009) ↔ `:156-162`, `TECH-SPEC.md:359-374` | ADR-009 lists three test levels. Its revisit trigger has fired: spec §10 adds the wired-use-case and input levels. | Amend ADR-009 at the next doc-sync. |
| 15 | Strayed | Low | `CLAUDE.md:66` ↔ `BRIEF.md:97-102` | The out-of-scope paraphrase leaves out "UI/API features beyond the thin entry points" and "concurrent access". | Append both. |
| 16 | Strayed | Low | `README.md:10` ↔ `CLAUDE.md:30` | The README says `pnpm install`; agents are told, and allowlisted for, `--frozen-lockfile`. | PR-00b (owns README) adds the flag. |
| 17 | Strayed | Low | `claude-md-stress-test-2026-12-04.md:19-36` | First-run dispositions cite "rule 10", "DoD" and so on, which don't exist in the merged CLAUDE.md. This is historical. | Add a note that the table refers to the pre-merge draft. |

**Item checks requested for this run:**
- **Port parity: clean.** All 8 roadmap §7 ports have both allow rules, and settings has no extra ports.
- **Reuse/persistence wording: clean.** No current doc says e2e reuses a server or that data persists across runs.
- **ADR-013: consistent**, apart from #6.
- **Stale references: none.** Every named agent, skill, template and existing file exists. Every missing path is a planned "(new)" file.

## Traceability chain

| ID | Brief | Spec § | Matrix | Roadmap | Code | Tagged test | Status |
|---|---|---|---|---|---|---|---|
| FR-01 | :38-44 | §4 | ✅ | Delivered; deltas PR-00b | ✅ | ✅ `task.test.ts:5`, `create-task.test.ts:8`, `contract.ts:15`, `e2e:15,29,46` | Delivered |
| FR-02 | :46-52 | §3.2, §5, §8.1 | 9 rows | PR-01 | planned | – | Planned |
| FR-03 | :54-61 | §3.1, §3.3, §6, §8.2 | 8 rows | PR-02, PR-00b, PR-04 | planned | – | Planned |
| FR-04 | :63-73 | §3.1, §3.4, §7 | 7 rows | PR-00a, PR-03, PR-04 | planned | – | Planned (e2e gated by OQ-02) |
| NFR-01 | :81 | §3.4, TD-08 | ✅ | PR-00a, PR-03 | `Clock` port + `systemClock`, unwired; no clock reads in the core | – | Planned |
| NFR-02 | :82 | §4, §5, §8.4 | 5 rows | PR-00b, PR-01 | Partial (409, blank title, malformed JSON) | ✅ `contract.ts:15`, `e2e:29` | Partial |
| NFR-03 | :83 | §3.5 | ✅ | PR-02, PR-03 | Repo copies, fresh views | ✅ `contract.ts:41` | Partial |
| NFR-04 | :84 | §3.1, §7, TD-01 | ✅ | PR-00a, PR-03 | planned | – | Planned |
| D-01 | :108 | §3.1, §8.1 | ✅ | Delivered (create); PR-01 | ✅ `toTaskKey` | ✅ `task.test.ts:31`, `e2e:46` | Delivered (provisional) |
| D-02 | :109 | §3.1, §5 | ✅ | PR-01 | planned | – | Planned |
| D-03 | :110 | §3.1, §7 | ✅ | PR-00a | planned | – | Planned |
| D-04 | :111 | §3.1, §6 | ✅ | PR-00a, PR-02 | planned | – | Planned |
| D-05 | :112 | §4, §6 | ✅ | Delivered; PR-02 | ✅ | ✅ `create-task.test.ts:8`, `:28-37` | Delivered |
| D-06 | :113 | §4 | ✅ | Delivered | ✅ | ✅ `create-task.test.ts:8` | Delivered |
| D-07 | :114 | §4 | ✅ | Delivered | ✅ | ✅ `task.test.ts:5` | Delivered |
| D-08 | :115 | §8.3 TD-07 | ✅ | PR-00b | Partial (custom envelope until TD-07) | ✅ `e2e:46` | Partial |
| D-09 | :116 | §1, §5-§7 | n/a | n/a | ✅ `ctx` on every use case | n/a | Delivered |
| D-10 | :117 | §3.1, §7 | ✅ | PR-00a, PR-03 | planned | – | Planned (provisional) |
| **D-11** | :118 | **none** | **none** | **none** | Partial | – | **Missed (#1)** |
| Entry points | :86-91 | §8, §9 | ✅ | PR-00b, PR-00c | UI + `GET`/`POST /api/tasks`; TD-11 defect present | via FR-01 e2e | Partial |

**Backward trace:** every module, spec section and slice traces to an FR, NFR, D, TD, entry point or ADR. Nothing touches the brief's Out-of-scope list. **No Overbuilt findings.**

## Gates

| TD/OQ | State | Gates |
|---|---|---|
| TD-01, TD-02, TD-08, TD-10 | deferred+default (B, C, B, C) | PR-00a |
| TD-06, TD-07, TD-12 | deferred+default (C, C, A) | PR-00b |
| TD-09, TD-11 | deferred+default (A, B) | PR-00c |
| TD-03, TD-05 | deferred+default (B, B) | PR-01 |
| TD-04 | deferred+default (A) | PR-02, PR-03 |
| OQ-01 | deferred+default (provisional D-01) | PR-00a pinned test |
| OQ-02 | deferred+default (allowed) | PR-03 e2e; "reject" means re-plan PR-03 |
| OQ-03 | deferred+default (title A-Z, D-10) | PR-03 |
| OQ-04 | deferred+default (no limit; 431 documented) | PR-01 |
| OQ-05 | deferred+default (accepted limitation); still labelled "proposed" outside the brief (#5) | PR-01 |

No gate is unowned. The decider is the product owner with the peer engineers, on build day.

## Checks run

- `pnpm check`: **passed.** Lint and typecheck are clean; 3 files, 20 tests.
- e2e: not run, per the skill. It last passed on ports 3100, 3110 and 3111 before 43fb5a4 was committed.
- **ID inventory:** FR-01..04, NFR-01..04, D-01..11, OQ-01..05, TD-01..12, ADR-001..013, PR-00a/b/c, PR-01..04. No orphan IDs.
- **Spot-checked by the author:** D-11 is absent from the spec and roadmap (#1); `container.ts` registrations need import lines (#2); `.claude/settings.local.json` is gitignored.
- **Planned, not drift:**
  - `{ data }` POST response, the error envelope and `z.object` (PR-00b);
  - query dispatch (PR-00b/02/03);
  - PATCH (PR-01);
  - `ordering.ts` and `lifecycle.ts` (PR-00a/PR-01);
  - the `TasksPanel` date defect (PR-00c);
  - the "Sort by index" comment (PR-00a).

**Fix first:** #1 (cite D-11) and #2 (allow the needed import lines) before Wave 1 slices run unattended. Then one sweep for #3, #4 and #5 (versions and status).
