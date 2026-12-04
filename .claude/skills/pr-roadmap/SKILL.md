---
name: pr-roadmap
description: Turn a signed-off (or default-accepted) tech spec into a PR delivery roadmap. The roadmap has dependency-ordered PR slices, an explicit file-ownership matrix, parallel waves for multi-agent builds, and the decisions that gate each slice. Use when a spec is ready to plan delivery, or when the spec changes and the roadmap must be re-sliced. Writes docs/roadmap/DELIVERY-ROADMAP.md. Plans only; never implements.
---

# PR roadmap

Produce `docs/roadmap/DELIVERY-ROADMAP.md` from `docs/specs/TECH-SPEC.md`. **Do not write or change code.**

## Inputs

- `docs/product/BRIEF.md`: requirement IDs, decisions, open questions.
- `docs/specs/TECH-SPEC.md`: TDs, the test matrix (§10), change surface and foundation (§11), risks (§12).
- `docs/ARCHITECTURE.md`, `CLAUDE.md`, and the current `src/` and `e2e/` trees. Verify file paths against what exists, or say a file is new.
- The slice skeleton: `docs/templates/pr-slice.md`.

## Procedure

1. **Inventory.** List every requirement ID, decision and test-matrix row in scope. Each must end up in exactly one slice, or be explicitly marked "already delivered".
2. **Find the shared hotspots.** Any file or module touched by two or more requirements is a hotspot. Everything a hotspot needs goes into a **foundation slice** that runs first: splits, shared helpers, cross-cutting format and lint changes. Keep foundation slices free of FR-specific behaviour, except for pure shared helpers the spec assigns to the foundation.
3. **Slice per requirement.** One slice per FR after the foundation, sized so one agent can finish it in one session. As a rule of thumb, no slice should need more than about 12 files or mix more than 3 layers of new behaviour. Split if it's bigger.
4. **Assign file ownership.** Every file any slice touches is owned by **exactly one slice per wave**. Two slices in the same wave must not share a file. Allow one exception: append-only entries (for example registering a use case in `container.ts`), each with the import lines it needs. List these as "shared, append-only" and accept a trivial merge.
5. **Draw the dependency graph.** Slice B depends on slice A only if B needs A's code or behaviour. Move cross-requirement tests (for example "complete removes a task from the overdue view") into a later **integration slice** so parallel slices stay independent.
6. **Form waves.** A wave is a set of slices with no dependencies between them and no file overlap. Waves run in order; slices within a wave can run as parallel agents, each in its own git worktree.
7. **Gate.** For each slice, list the TDs and OQs that must be decided before it starts, and the default to use if they aren't.
8. **Fill the slice card** for each slice using `docs/templates/pr-slice.md`.
9. **Check yourself:**
   - every in-scope ID appears in exactly one slice;
   - no file is owned twice within a wave;
   - every dependency points to an earlier wave;
   - every slice's tests come from the spec matrix;
   - no slice contains anything the spec doesn't.

## Output structure

1. Summary: waves at a glance (a Mermaid `flowchart LR` of slices and dependencies), and the critical path.
2. Gating decisions table: decision → slices blocked → default.
3. Wave-by-wave slice cards.
4. File-ownership matrix (files × slices).
5. Coverage table: requirement or matrix row → slice.
6. Multi-agent execution notes: how many agents per wave, which agent to brief (`slice-builder`), worktree isolation, merge order, what the orchestrator verifies between waves.
7. Changelog.
