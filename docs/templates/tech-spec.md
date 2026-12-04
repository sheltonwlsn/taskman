# Tech Spec: <feature or scope>

<date> · **Status: Draft vX.Y**

| | |
|---|---|
| Requirements | `docs/product/BRIEF.md` vX.Y: FR-xx…, NFR-xx…, D-xx… |
| Architecture | `docs/ARCHITECTURE.md` |
| API contract | `docs/specs/openapi.yaml` (if the API changes) |
| Scope | <which requirements and entry points> |

> Rules: cite requirement IDs in every section. Every choice with real alternatives is a `TD-##` with options, trade-offs and a recommendation; signed-off TDs become ADR rows. Each requirement section must be implementable on its own, given the cross-cutting sections and the API contract.

## 1. Traceability
| Requirement | Spec section | Code today | Tests |
|---|---|---|---|

## 2. Technical decisions requiring sign-off
| ID | Decision | Recommended | Section |
|---|---|---|---|

## 3. Cross-cutting design
<!-- Domain additions, port changes, where logic runs, time, encapsulation. Put TD tables inline. -->

**TD-xx: <question>**

| Option | Pros | Cons |
|---|---|---|
| A. … | | |
| **B. …** *(recommended)* | | |

## 4+. One section per requirement
<!-- Core (use case, inputs, errors), API, UI. Only what this requirement needs. -->

## N. API contract
## N. UI entry point
## N. Test strategy and matrix
| Requirement and criterion | Level | Test |
|---|---|---|

## N. Change surface and parallelisation hotspots
| File | Touched by | Conflict risk | Mitigation |
|---|---|---|---|

## N. Risks and open items
## N. Out of scope
