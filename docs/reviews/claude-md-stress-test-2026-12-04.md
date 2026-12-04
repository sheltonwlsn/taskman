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

> **Note (Dec 4, 2026):** this table's dispositions cite rule numbers and section names ("rule 10", "DoD") from the pre-merge draft of CLAUDE.md. The merged CLAUDE.md is organised by topic, so those numbers no longer exist. Kept as a historical record.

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

---

## Final run: merged CLAUDE.md (product owner's version + draft)

Dec 4, 2026 · Same agent (`claude-md-stress-tester`, now registered) · **Verdict: EFFECTIVE WITH GAPS → all findings fixed**

**Merge decisions** (made before this run):
- The product owner's structure is the backbone (Architecture, Behaviour to preserve, Working in this repo). The draft's specific rules were kept where the first run showed they matter.
- Two conflicts were resolved:
  - **"A single task service can own the operations"** became one use case per file, because parallel slices need disjoint files. Recorded as **ADR-013**; the owner's "only add an abstraction when it clarifies a boundary or serves a real caller" principle is kept.
  - **"Run the full suite"** (the owner's rule) replaces the draft's "full e2e only if shared code changed". Per-slice ports make it affordable.

**Owner-intent check:** every rule from the owner's version is preserved; "keep changes focused" had been narrowed too far (finding 1).

**Scenarios:** 24 run; 15 PASS, 8 GAP, 1 WRONG. The WRONG was the orchestrator being told it couldn't merge or do doc-sync.

| # | Sev. | Finding (short) | Disposition |
|---|---|---|---|
| 1 | Major | Rules written only for slice agents; they block the orchestrator and over-apply to interactive sessions | **Fixed:** "Your role" rule (slice agent / orchestrator / interactive), port 3100 for sessions without a slice |
| 2 | Major | "The single line" append-only wording blocks Wave 1 (four append-only files each) | **Fixed:** one appended entry per listed file; never edit existing lines |
| 3 | Major | slice-builder's iteration command lacked `E2E_PORT` (regression of first-run WRONG #17) | **Fixed** in slice-builder; CLAUDE.md now says every Playwright command needs the port |
| 4 | Minor | No rule for a human choosing a non-recommended TD option, or for gates passed in the task brief | **Fixed:** "TDs" rule |
| 5 | Minor | "The product owner edits the brief, not you" refuses explicit owner requests | **Fixed:** edit only when the owner explicitly asks; add a D-## row, changelog entry and gate update |
| 6 | Minor | "Validate at the public boundary" ambiguous | **Fixed:** the use case is the boundary; http/ parses only HTTP shapes |
| 7 | Minor | No definition of done beyond tests and the report | **Fixed:** "Done" bullet (commit on branch, no push or PR unless asked, PR body in report); slice-builder aligned |
| 8 | Minor | Out-of-scope paraphrase incomplete and misattributed | **Fixed** |
| 9 | Minor | slice-builder put `@new` on all tests | **Fixed:** `@new` on e2e only |
| 10 | Minor | `node_modules` missing in any checkout, not just worktrees; allowlist | **Fixed** (wording). **Allowlist is left to the product owner** (permission settings). |
| 11 | Minor | Conflict rule unclear on whether to apply precedence | **Fixed:** report which side precedence favours, don't apply it |
| 12 | Nit | AGENTS.md regeneration by Next.js | **Fixed:** leave it out of the commit and mention it |
| 13 | Nit | Dropped "wiring memo is fine" clause (regression) | **Fixed** |
| 14 | Nit | "Templates" line is bloat | **Fixed:** cut |

**Also fixed (stale text the tester found):**
- ARCHITECTURE "Mutations call `refresh()`" is now limited to Server Actions;
- the spec header now cites ADR-013;
- the WORKPLAN step 3 status is updated;
- the PR template has a "Checks run" section.

**Open items, resolved with the product owner (same day):**
1. **Allowlist.** The product owner asked for autonomous environment setup, with package changes needing approval. `.claude/settings.json` now:
   - allows `pnpm install --frozen-lockfile`, `pnpm exec playwright install chromium`, and the git commands a slice needs (status, diff, log, `switch -c slice/*`, `worktree add`, add, commit);
   - has `ask` rules for package changes (`pnpm add/i/remove/update/dlx`, `npx`, `npm install`, `yarn add`) and `git push`. Ask beats allow, and ask rules still prompt in auto mode.
   - Remaining gap: `pnpm install <name>` can't get an ask rule without also catching `pnpm install --frozen-lockfile`. It isn't allowlisted, so it still needs approval or the auto-mode classifier.
2. **`E2E_PORT` prefix.** `Bash(pnpm test:e2e)` does **not** match `E2E_PORT=3101 pnpm test:e2e`. Per the permissions docs, allow rules only strip a known-safe set of env vars. Each roadmap §7 port now has its own allow rules. A wildcard (`E2E_PORT=* pnpm test:e2e`) was rejected: `*` matches any text, so it would allow any command that ends in `pnpm test:e2e`.
3. **Port clashes** (verified with two worktrees):
   - Two suites on 3110 and 3111 passed at the same time.
   - A run on a port held by another checkout's server **passed silently against that checkout's code**.
   - `reuseExistingServer` is now `false`, so that case fails with "already used". CLAUDE.md, slice-builder and roadmap §7 are updated to match.
