## Slice

PR-XX from `docs/roadmap/DELIVERY-ROADMAP.md`: <title>

## Delivers

| Requirement / decision | Acceptance criterion | Test (tagged) |
|---|---|---|
| FR-.. | … | `file › test name` |

## Decisions

- TDs signed off for this PR (ADR rows listed under doc-sync): …
- Defaults assumed for undecided TDs/OQs: …
- Open questions touched or forced: …

## Checklist (CLAUDE.md "Definition of done")

- [ ] `pnpm check` passes
- [ ] The slice's e2e files pass on its `E2E_PORT` (roadmap §7), plus the full suite if shared UI or API code changed
- [ ] Only files owned by this slice changed (plus declared append-only lines)
- [ ] No business rules outside `domain/` / `application/`
- [ ] Owned docs updated; shared-doc changes (ARCHITECTURE ADRs and directory map, `openapi.yaml`) listed below for the doc-sync step

## Doc-sync needed

- …
