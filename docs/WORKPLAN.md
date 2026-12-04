# Workplan: pre-build preparation

> **Scope of this phase: documentation and harness only. No feature code is written.** Phase complete on Dec 4, 2026, apart from merging the product owner's `CLAUDE.md` (step 3). Next: build day (roadmap Wave 0), after deciding the gating TDs and OQs.
> Each step produces a reviewed doc (and, where noted, reusable harness assets) before the next one starts.

## Steps

| # | Step | Output | Inputs needed from product owner | Status |
|---|---|---|---|---|
| 1 | Product brief + requirements | `docs/product/BRIEF.md` (v0.2); Task data model applied to the scaffold | Problem, users, functional + non-functional requirements, guardrails, success measures, out-of-scope | 🟢 Done. Open: OQ-01 to OQ-04, plus the proposed OQ-05 from the spec, deferred to build day; Users, Success measures and Timeline are TBD |
| 2 | Tech spec for upcoming features | `docs/specs/TECH-SPEC.md`, `docs/specs/openapi.yaml` | Approved brief; any technical constraints not yet captured | 🟢 v0.2, after independent review (`docs/reviews/tech-spec-review-v0.1.md`). Sign-off on TD-01 to TD-12 and OQ-01 to OQ-05 is deferred to build day with the peer engineers; recommended options are the working defaults. |
| 3 | Stress test `CLAUDE.md` against brief + spec | `CLAUDE.md`, `docs/reviews/claude-md-stress-test-<date>.md` | Your draft `CLAUDE.md` | 🟡 Draft `CLAUDE.md` written from the docs, stress-tested (`claude-md-stress-test-2026-12-04.md`: 21 findings, 20 fixed, 1 kept on purpose). **Your own `CLAUDE.md` is still to merge:** re-run `claude-md-stress-tester` after merging. |
| 4 | PR delivery roadmap | `docs/roadmap/DELIVERY-ROADMAP.md` | Approved spec; team/agent capacity; any sequencing constraints | 🟢 v0.1: 7 slices in 3 waves, with a file-ownership matrix and gating decisions. Plan only. |
| 5 | Drift check: docs ↔ docs ↔ repo | `docs/reviews/drift-check-<date>.md` | — | 🟢 `drift-check-2026-12-04.md`: 23 findings (3 Missed, 0 Overbuilt, 20 Strayed, none High); all fixed. Re-run between delivery waves. |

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
| `CLAUDE.md` ✅ (draft) | Project instructions | `/CLAUDE.md` | 3 | Conventions, commands, boundaries, definition of done |
| `claude-md-stress-tester` ✅ | Subagent | `.claude/agents/claude-md-stress-tester.md` | 3 | Scenario-based test of `CLAUDE.md` against the brief and spec |
| `drift-check` ✅ | Skill | `.claude/skills/drift-check/SKILL.md` | 5 | Repeatable traceability + doc/code consistency audit |
| `spec-reviewer` ✅ | Subagent | `.claude/agents/spec-reviewer.md` | 2 | Read-only review of a spec against the brief, `ARCHITECTURE.md`, the OpenAPI contract and the code |
| `pr-roadmap` ✅ | Skill | `.claude/skills/pr-roadmap/SKILL.md` | 4 | Turn a spec into dependency-ordered, parallelisable PR slices |
| `slice-builder` ✅ | Subagent | `.claude/agents/slice-builder.md` | 4 | Implement one roadmap slice in its own worktree, within its owned files |
| PR template ✅ | GitHub template | `.github/pull_request_template.md` | 4 | Traceability checklist and doc-sync list per PR |
| Doc templates ✅ | Templates | `docs/templates/` | 1, 2, 4 | Brief, spec and PR-slice skeletons with requirement-ID slots |

Settled conventions are kept in the repo (`CLAUDE.md`, `docs/`), not in personal or session memory, so every engineer and agent gets them.
