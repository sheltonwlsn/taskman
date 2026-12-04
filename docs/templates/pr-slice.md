### PR-XX: <title>

| | |
|---|---|
| Wave | <n> (parallel with: PR-.., or "alone") |
| Delivers | FR-.., NFR-.., D-.. (acceptance criteria: …) |
| Spec | TECH-SPEC §.. ; TDs: TD-.. |
| Depends on | PR-.. (why) |
| Gated by | TD-.. / OQ-.. → default if undecided: … |
| Size | S / M / L (≈ files) |

**Goal.** One or two sentences on the user-visible or contract-visible outcome.

**Owns (may create or edit):**
- `path/…`

**Shared, append-only:** `path/…` (one entry plus its imports; name the entry)

**Must not touch:** files owned by parallel slices (list them), plus anything not listed above.

**Tests (from TECH-SPEC §10.3):**
- [ ] `<level>` `<file>`: <criterion> (`@FR-..`)

**Docs:** edit only the docs listed under **Owns**. Shared-doc changes (ADR rows, directory map, `openapi.yaml`) are listed for the doc-sync step (roadmap §4).

**Definition of done:** CLAUDE.md "Working in this repo" (full suite, tagged tests, owned files only, report), plus the items above.
