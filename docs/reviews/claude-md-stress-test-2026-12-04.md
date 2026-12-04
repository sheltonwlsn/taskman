# Review record: CLAUDE.md stress test

Dec 4, 2026 · Tester: independent `claude-md-stress-tester` agent (`.claude/agents/claude-md-stress-tester.md`), read-only · Target: the draft `CLAUDE.md` (written from the docs; the product owner's own CLAUDE.md is still to be merged) · **Verdict: EFFECTIVE WITH GAPS**

**Scenarios:** 19 run. 6 PASS, 11 GAP, 2 WRONG.
- **WRONG #2:** `refresh()` in a route handler would return 500 after the write was already stored.
- **WRONG #17:** parallel worktrees share e2e port 3100, so they reuse each other's servers.

**Passed:** UI never filters (FR-03), isOverdue in a component (NFR-01 trap), returning internal arrays (NFR-03), delete and rename bait, adding a `createdAt` field, Server Actions vs API plus `instanceof`.

Before acting, the author checked the findings that would change behaviour:
- the bundled `refresh.md` says it can **only** be called from Server Actions;
- `config-shared.js` has `agentUpgrade: 'security'`;
- `playwright.config.ts` hard-coded port 3100 with `reuseExistingServer: !CI`.

| # | Sev. | Finding (short) | Disposition |
|---|---|---|---|
| 1 | Major | Parallel e2e collide on :3100; fresh worktrees lack `node_modules` | **Fixed:** `E2E_PORT` in `playwright.config.ts`; CLAUDE.md commands; slice-builder; roadmap §7. Adding `pnpm install` to the shared permission allowlist is **left to the product owner** (permission settings). |
| 2 | Major | "Mutations call `refresh()`" is wrong for route handlers | **Fixed:** rule 10 |
| 3 | Major | Rule 9 missed `searchParams` and GET handlers under Cache Components | **Fixed:** rule 9 |
| 4 | Major | No statement of project state or build order | **Fixed:** "State" line |
| 5 | Major | No rule for requests that contradict the brief or settle an OQ; OQ-05 isn't in the brief | **Fixed:** "Scope and decisions" |
| 6 | Major | "Stop on any disagreement" vs expected lag; the ARCHITECTURE header contradicted doc-sync | **Fixed:** "Docs describe the target" paragraph; ARCHITECTURE.md header rewritten |
| 7 | Major | Ownership source ambiguous (spec §11 vs roadmap §5); append-only lines and unowned files unaddressed | **Fixed:** the "Ownership" rule |
| 8 | Major | AGENTS.md invites Next.js upgrades; the dependency rule contradicted doc-sync | **Fixed:** the "Dependencies" rule |
| 9 | Minor | Ordering not routed through `ordering.ts`; `localeCompare` not forbidden | **Fixed:** rule 8 |
| 10 | Minor | No ban on a test-only clock or seeding route; `Date()` missing | **Fixed:** rule 3 |
| 11 | Minor | HTTP parsing location ambiguous | **Fixed:** rule 2 |
| 12 | Minor | Tag format didn't match what drift-check greps | **Fixed:** "Tags" |
| 13 | Minor | DoD e2e requirement contradicted slice-builder | **Fixed:** DoD |
| 14 | Minor | "Only container.ts chooses implementations" vs wired tests; input-boundary test level missing | **Fixed:** rule 1, test list |
| 15 | Minor | Store persists across runs; helper placement; fixed dates rely on OQ-02 | **Fixed:** "e2e data" |
| 16 | Minor | Module-scope state is also unsafe across bundles | **Fixed:** rule 6 |
| 17 | Minor | No git conventions | **Fixed:** branch rule; never merge or push to `main` |
| 18 | Nit | Harness list duplicates what Claude Code shows | **Fixed:** cut to one line |
| 19 | Nit | "`domain/` imports nothing" inaccurate | **Fixed** |
| 20 | Nit | The draft-status HTML comment is process noise | **Kept** until the product owner's CLAUDE.md is merged, then delete |
| 21 | Nit | Spec §13 exclusions missing | **Fixed** |

**Size:** about 82 lines before, 99 after; the cuts and additions roughly match the tester's estimate. **Re-run** this agent after merging the product owner's CLAUDE.md.
