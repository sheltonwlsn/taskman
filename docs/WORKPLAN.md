# Workplan: pre-build preparation

> **Scope of this phase: documentation and harness only. No feature code is written.** Phase complete on Dec 4, 2026. Build has started: Waves 0, 0b and 1 merged on Dec 4 (PRs #1 to #9), including tags through the core and API (brief v0.4). Next: roadmap Wave 2 (PR-04, PR-06).
> Each step produces a reviewed doc (and, where noted, reusable harness assets) before the next one starts.

## Steps

| # | Step | Output | Inputs needed from product owner | Status |
|---|---|---|---|---|
| 1 | Product brief + requirements | `docs/product/BRIEF.md` (v0.2); Task data model applied to the scaffold | Problem, users, functional + non-functional requirements, guardrails, success measures, out-of-scope | 🟢 Now v0.4 (tags: FR-05 to FR-08, D-12 to D-17). Open: OQ-01 to OQ-09; Users, Success measures and Timeline are TBD |
| 2 | Tech spec for upcoming features | `docs/specs/TECH-SPEC.md`, `docs/specs/openapi.yaml` | Approved brief; any technical constraints not yet captured | 🟢 Now v0.3.3, after independent review (`docs/reviews/tech-spec-review-v0.1.md`) and a review of the tags section. Wave 0's TDs are signed off (ADR-014 to ADR-022). TD-03 to TD-05 and TD-13 to TD-16 are built on defaults (ADR-023 to ADR-029, pending sign-off). TD-17 and the OQs are still open. |
| 3 | Stress test `CLAUDE.md` against brief + spec | `CLAUDE.md`, `docs/reviews/claude-md-stress-test-<date>.md` | Your draft `CLAUDE.md` | 🟢 Product owner's `CLAUDE.md` merged with the draft (Dec 4), then stress-tested a final time (`claude-md-stress-test-2026-12-04.md`, final run: all 14 findings fixed). Re-run `claude-md-stress-tester` whenever `CLAUDE.md`, the brief or the spec change. |
| 4 | PR delivery roadmap | `docs/roadmap/DELIVERY-ROADMAP.md` | Approved spec; team/agent capacity; any sequencing constraints | 🟢 Now v0.2.1: 10 slices in 4 waves; Waves 0, 0b and 1 merged, Wave 2 (PR-04, PR-06) next. File-ownership matrix and gating decisions. |
| 5 | Drift check: docs ↔ docs ↔ repo | `docs/reviews/drift-check-<date>.md` | — | 🟢 `drift-check-2026-12-04.md` (23 findings), re-run as `-r2` (17), `-r3` (13, after Wave 0 and tags) and `-r4` (13, after Wave 1). Remaining findings are logged in each report. Re-run between delivery waves. |

## Conventions (so steps 4 and 5 are mechanical, not judgement calls)

- **Requirement IDs:** `FR-##` (functional) and `NFR-##` (non-functional), as used in `docs/product/BRIEF.md`. The brief's NFRs are its guardrails. IDs are never reused or renumbered. Retired requirements are marked `Withdrawn`, not deleted.
- **Priority:** not used yet. Every FR in the brief is in scope for this iteration; introduce MoSCoW if scope ever has to be cut.
- **Traceability:** every spec section cites the requirement IDs it satisfies. Every roadmap PR cites the spec sections and requirement IDs it delivers. Every E2E test is tagged with the requirement IDs it verifies. The drift check walks this chain in both directions:
  - **Missed:** a requirement with no spec section, PR or test.
  - **Overbuilt:** a spec section, PR, code path or test with no requirement behind it.
  - **Strayed:** docs that contradict each other or the code (for example, `ARCHITECTURE.md` vs `src/`).
- **Decisions:** product decisions are `D-##` rows in the brief. Technical decisions are `TD-##` in the spec until signed off, then ADR rows in `docs/ARCHITECTURE.md`.

## Reusable harness assets (all live in this repo)

Each asset is created in the step where it's first needed, then reused.

| Asset | Type | Location | Created in step | Purpose |
|---|---|---|---|---|
| `CLAUDE.md` ✅ | Project instructions | `/CLAUDE.md` | 3 | Conventions, commands, boundaries, definition of done |
| `claude-md-stress-tester` ✅ | Subagent | `.claude/agents/claude-md-stress-tester.md` | 3 | Scenario-based test of `CLAUDE.md` against the brief and spec |
| `drift-check` ✅ | Skill | `.claude/skills/drift-check/SKILL.md` | 5 | Repeatable traceability + doc/code consistency audit |
| `spec-reviewer` ✅ | Subagent | `.claude/agents/spec-reviewer.md` | 2 | Read-only review of a spec against the brief, `ARCHITECTURE.md`, the OpenAPI contract and the code |
| `pr-roadmap` ✅ | Skill | `.claude/skills/pr-roadmap/SKILL.md` | 4 | Turn a spec into dependency-ordered, parallelisable PR slices |
| `slice-builder` ✅ | Subagent | `.claude/agents/slice-builder.md` | 4 | Implement one roadmap slice in its own worktree, within its owned files |
| PR template ✅ | GitHub template | `.github/pull_request_template.md` | 4 | Traceability checklist and doc-sync list per PR |
| Doc templates ✅ | Templates | `docs/templates/` | 1, 2, 4 | Brief, spec and PR-slice skeletons with requirement-ID slots |

Settled conventions are kept in the repo (`CLAUDE.md`, `docs/`), not in personal or session memory, so every engineer and agent gets them.
