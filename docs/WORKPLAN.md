# Workplan: pre-build preparation

> **Scope of this phase: documentation and harness only. No feature code is written.**
> Each step produces a reviewed doc (and, where noted, reusable harness assets) before the next one starts.

## Steps

| # | Step | Output | Inputs needed from product owner | Status |
|---|---|---|---|---|
| 1 | Product brief + requirements | `docs/product/BRIEF.md` (v0.2); Task data model applied to the scaffold | Problem, users, functional + non-functional requirements, guardrails, success measures, out-of-scope | 🟢 Done, pending review. Open: OQ-01 to OQ-04 (engineering discussion); Users, Success measures and Timeline are TBD |
| 2 | Tech spec for upcoming features | `docs/specs/TECH-SPEC.md` | Approved brief; any technical constraints not yet captured | ⚪ Pending |
| 3 | Stress test `CLAUDE.md` against brief + spec | `CLAUDE.md` (revised), `docs/reviews/claude-md-stress-test.md` | Your draft `CLAUDE.md` | ⚪ Pending |
| 4 | PR delivery roadmap | `docs/roadmap/DELIVERY-ROADMAP.md` | Approved spec; team/agent capacity; any sequencing constraints | ⚪ Pending |
| 5 | Drift check: docs ↔ docs ↔ repo | `docs/reviews/drift-check-<date>.md` | — | ⚪ Pending |

## Conventions (so steps 4 and 5 are mechanical, not judgement calls)

- **Requirement IDs:** `FR-##` (functional) and `NFR-##` (non-functional), as used in `docs/product/BRIEF.md`. The brief's NFRs are its guardrails. IDs are never reused or renumbered. Retired requirements are marked `Withdrawn`, not deleted.
- **Priority:** MoSCoW (`Must` / `Should` / `Could` / `Won't (this iteration)`).
- **Traceability:** every spec section cites the requirement IDs it satisfies. Every roadmap PR cites the spec sections and requirement IDs it delivers. Every E2E test is tagged with the requirement IDs it verifies. The drift check walks this chain in both directions:
  - **Missed:** a requirement with no spec section, PR or test.
  - **Overbuilt:** a spec section, PR, code path or test with no requirement behind it.
  - **Strayed:** docs that contradict each other or the code (for example, `ARCHITECTURE.md` vs `src/`).
- **Decisions** go in the decision log in `docs/ARCHITECTURE.md` (ADR rows), not scattered across docs.

## Reusable harness assets (all live in this repo)

Candidates identified so far. Each is created in the step where it is first needed, then reused.

| Asset | Type | Location | Created in step | Purpose |
|---|---|---|---|---|
| `CLAUDE.md` | Project instructions | `/CLAUDE.md` | 3 | Conventions, commands, boundaries, definition of done |
| `drift-check` | Skill | `.claude/skills/drift-check/` | 5 | Repeatable traceability + doc/code consistency audit |
| `spec-reviewer` | Subagent | `.claude/agents/` | 2 | Read-only review of a spec against the brief and `ARCHITECTURE.md` |
| `pr-roadmap` | Skill | `.claude/skills/pr-roadmap/` | 4 | Turn a spec into dependency-ordered, parallelisable PR slices |
| Doc templates | Templates | `docs/templates/` | 1–2 | Brief / spec / PR-slice skeletons with requirement-ID slots |

Settled conventions are kept in the repo (`CLAUDE.md`, `docs/`), not in personal or session memory, so every engineer and agent gets them.
