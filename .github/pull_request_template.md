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
- Trade-offs worth discussing: …

## Checks run

- `pnpm check`: …
- `E2E_PORT=… pnpm test:e2e`: …

## Checklist (CLAUDE.md "Working in this repo")

- [ ] `pnpm check` passes
- [ ] Full e2e suite passes on the slice's `E2E_PORT` (roadmap §7)
- [ ] Only files owned by this slice changed (plus declared append-only entries and their imports)
- [ ] No business rules outside `domain/` / `application/`
- [ ] Owned docs updated; shared-doc changes (ARCHITECTURE ADRs and directory map, `openapi.yaml`) listed below for the doc-sync step

## Doc-sync needed

- …
