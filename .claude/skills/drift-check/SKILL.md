---
name: drift-check
description: Audit the repo for drift between requirements, docs and code. Walks the traceability chain in both directions (brief → spec → roadmap → code → tagged tests, and back) and checks every doc against the others and against the code. Classifies each finding as Missed, Overbuilt or Strayed. Use between delivery waves, before a release, or whenever docs or code changed and you're unsure they still agree. Writes docs/reviews/drift-check-<YYYY-MM-DD>.md. Audits only; fixes nothing unless asked.
---

# Drift check

Produce `docs/reviews/drift-check-<YYYY-MM-DD>.md`. **Report; don't fix.** Fixes are a separate, explicit step.

## Sources

| Layer | Files |
|---|---|
| Requirements | `docs/product/BRIEF.md` (FR, NFR, D, OQ, out of scope, entry points) |
| Design | `docs/specs/TECH-SPEC.md` (TDs, §10 matrix, §11 change surface), `docs/specs/openapi.yaml` |
| Plan | `docs/roadmap/DELIVERY-ROADMAP.md`, `docs/WORKPLAN.md` |
| Architecture | `docs/ARCHITECTURE.md` (layer table, directory map, request flows, error table, ADRs, known limitations) |
| Instructions | `CLAUDE.md`, `.claude/agents/*`, `.claude/skills/*`, `.claude/settings.json`, `.github/pull_request_template.md` |
| Code | `src/**`, `e2e/**`, `eslint.config.mjs`, `package.json`, `playwright.config.ts`, `vitest.config.mts`, `README.md` |

## Procedure

1. **ID inventory.** Extract every `FR-##`, `NFR-##`, `D-##`, `OQ-##`, `TD-##`, `ADR-###` and `PR-XX` with its defining location. Useful commands:
   - `grep -rnoE "\b(FR|NFR|D|OQ|TD)-[0-9]{2}\b" docs src e2e CLAUDE.md | sort | uniq -c`
   - `grep -rnE "@(FR|NFR|D)-[0-9]{2}|describe\(\"(FR|NFR)-" src e2e`
2. **Forward trace (Missed).** For each requirement, acceptance-criterion bullet and decision, check four things:
   - a spec section cites it;
   - a test-matrix row covers it;
   - a roadmap slice owns it, or it's marked delivered;
   - if marked delivered, code implements it **and** a test tagged with its ID exists.

   Record the chain per ID in a table.
3. **Backward trace (Overbuilt).** For each spec section, roadmap slice, code module (exported use case, route, component, port method) and test, check it traces to a requirement, decision, TD or entry point. Anything that doesn't is Overbuilt, unless an ADR justifies it. Check explicitly against the brief's **Out of scope** list.
4. **Doc vs doc (Strayed).** Look for contradictions between the brief and spec, spec and openapi (paths, methods, codes, schemas), spec and roadmap (slices, files, dependencies), ARCHITECTURE and spec (ADRs vs TDs), CLAUDE.md and all of them, and WORKPLAN status vs reality. Also look for stale references: files, scripts, agents and skills that are named but don't exist.
5. **Doc vs code (Strayed).**
   - The ARCHITECTURE directory map vs the actual `src/` tree.
   - The layer table vs `eslint.config.mjs`.
   - The error table vs `presentation/shared/errors.ts`.
   - ADR claims vs code.
   - `openapi.yaml` vs `app/api/**` route handlers (the shipped subset). Distinguish "planned, not built yet", which is fine if the roadmap schedules it, from "contradicts".
   - README scripts vs `package.json`.
   - Provisional decisions: the code behaves as the brief says it provisionally should.
6. **Gates.** Every TD and OQ is in one of three states: decided, deferred with a default, or unowned. Unowned is a finding.
7. **Verify, don't assume.** Run `pnpm check`. Don't run e2e unless asked; it builds the app. Open files rather than trusting doc claims.

## Report format

```
# Drift check: <date>
Scope: <commit / branch> · Verdict: CLEAN | DRIFT FOUND (<n> Missed, <n> Overbuilt, <n> Strayed)

## Findings
| # | Type (Missed/Overbuilt/Strayed) | Severity (High/Med/Low) | Where (file:line ↔ file:line) | Finding | Suggested fix |

## Traceability chain
| ID | Brief | Spec § | Matrix | Roadmap | Code | Tagged test | Status |

## Gates
| TD/OQ | State (decided / deferred+default / unowned) | Gates |

## Checks run
- pnpm check: <result>
```

Severity: **High** means a requirement is unmet or wrongly met, or a contradiction would mislead an implementer. **Med** means rework is likely. **Low** is cosmetic or stale wording.
