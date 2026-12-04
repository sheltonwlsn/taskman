# Review record: TECH-SPEC v0.1

Dec 4, 2026 · Reviewer: independent `spec-reviewer` agent (`.claude/agents/spec-reviewer.md`), read-only, with no access to the author's reasoning · **Verdict: READY WITH FIXES** (0 blockers, 7 major, 10 minor, 5 nits) · Result: [TECH-SPEC v0.2](../specs/TECH-SPEC.md)

The author checked the reviewer's claims that depend on outside facts before acting on them:
- the Next.js hydration-flash guide exists and recommends an inline script;
- the bundled routing docs show `%2F` kept inside one segment, for Go route handlers only;
- Zod 4's `z.object` drops unknown keys.

| # | Sev. | Finding (short) | Disposition in v0.2 |
|---|---|---|---|
| 1 | Major | No FR-03 happy-path e2e test through either entry point | **Fixed:** matrix row added for API and UI, including the exclusion checks |
| 2 | Major | The FR-04 e2e strategy depends on OQ-02; "one rule" understated the work | **Fixed:** risk R-1 with options. **Raised to product owner.** |
| 3 | Major | §8.4 "unknown fields → 400" contradicts today's FR-01 (Zod drops them) | **Fixed:** §4 delta (`z.strictObject`, errors keyed by field name) and a matrix row |
| 4 | Major | TD-11 recommended the `useEffect` flash approach; the documented inline-script option was missing; the test wouldn't catch the defect | **Fixed:** option B (inline script) added and recommended; option A described correctly; the test pins `timezoneId` and `locale` |
| 5 | Major | `PATCH /api/tasks/{title}` can't address `.`/`..`, very long titles, unencoded `/` or malformed escapes | **Fixed:** limits table in §8.1 and R-2. **Proposed OQ-05; linked to OQ-04.** |
| 6 | Major | TD-10 loosened a boundary, contradicting ADR-002, and missed an option that loosens nothing | **Fixed:** new option C (wired tests in `composition/`) recommended; B notes the ADR it would need |
| 7 | Major | Shared `ordering.ts` would collide after the split; missing hotspot files; FR dependencies not stated | **Fixed:** §11 defines the foundation change, a full file table and FR dependencies |
| 8 | Minor | Specified API behaviours with no test row; D-05 message not asserted | **Fixed:** rows added (415 dropped, see #9) |
| 9 | Minor | 415 was overbuild, inconsistent between POST and PATCH, and missing from the §8 table | **Fixed:** TD-12 recommends no media-type check; 415 removed from the spec and openapi |
| 10 | Minor | TD-02 "trivial in SQL" inaccurate; coupling to OQ-01 not stated | **Fixed:** cons corrected; ordering pinned by a test |
| 11 | Minor | TD-08 misread ADR-006; rule missed `Date()` and `performance.now()` | **Fixed** |
| 12 | Minor | Transport schema location unspecified; ARCHITECTURE table said presentation could use domain *types* only | **Fixed:** §8.5 names `presentation/task/http/`. ARCHITECTURE table corrected: the code already imported values, so this was doc drift. |
| 13 | Minor | Repeated, empty and case-variant parameters undefined; UI handling of invalid URLs undefined | **Fixed:** TD-06 rules and §9.1 invalid-URL rules |
| 14 | Minor | Optimistic create appends in filtered views | **Fixed:** only in `view=all` (§9.2) |
| 15 | Minor | openapi has no 500 response | **Fixed:** `InternalError` on every operation |
| 16 | Minor | Error for an identity change in `update` unnamed | **Fixed:** plain `Error` (500), pinned in the contract |
| 17 | Minor | `%2F` claim overstated | **Fixed:** partial evidence cited; e2e test kept |
| 18 | Nit | TD-07 and TD-11 matrix rows untraceable | **Fixed:** tagged NFR-02 and "Entry points (defect fix)" |
| 19 | Nit | §13 attributed the spec's own exclusions to the brief | **Fixed** |
| 20 | Nit | "Sort by index" code comment contradicts TD-01 | **Deferred** to the foundation change (code; this step is docs only) |
| 21 | Nit | D-08 and D-09 not cited in the body | **Fixed** |
| 22 | Nit | "Reverts on 404/409" used HTTP codes for a Server Action | **Fixed** |

**Questions raised to the product owner:** OQ-02's effect on FR-04 e2e (R-1), 415 (answered by TD-12, which needs sign-off), and URL-unaddressable titles (proposed OQ-05).
