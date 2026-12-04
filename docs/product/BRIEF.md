# Task Manager: Product Brief

Dec 3, 2026 · @Shelton Wilson · **Status: Draft v0.3** (see [Changelog](#changelog))

## Summary

The Task Manager lets a user create tasks, complete them, and query them by priority and by overdue status.

This brief restates sections 4 and 5 of the Multiverse candidate brief as product requirements. Behaviour the source does not define is listed under [Decisions](#decisions) once settled, or under [Open questions](#open-questions) until then.

## Users

TBD.

## Success measures

TBD.

## Timeline

TBD.

## Task model

A task has four attributes.

| Attribute | Allowed values | Rules |
| --- | --- | --- |
| Title | Text | Unique. Acts as the task's identifier. Trimmed; must not be empty. Uniqueness ignores case (D-01, provisional). |
| Priority | HIGH, MEDIUM, LOW | Set at creation. Severity order is HIGH, then MEDIUM, then LOW. |
| Due date | A date and time | Optional. Given as ISO 8601 with an explicit timezone offset (D-06). |
| Status | PENDING, COMPLETE | New tasks start as PENDING (D-07). |

## Functional requirements

The system supports four operations. Acceptance criteria combine the operation's definition in section 4 with the guardrails in section 5.

### FR-01 Create a task

Create a task with a title, a priority, and an optional due date.

- The task is stored with the given title, priority and due date.
- A task can be created without a due date.
- Creating a task whose title already exists is rejected, and the existing task is unchanged.

### FR-02 Complete a task

Complete a task, identified by its title.

- The task's status becomes COMPLETE.
- A request for a title that does not exist is rejected cleanly, and no state changes.
- Completing a task that is already COMPLETE is rejected cleanly, and no state changes (D-02).

### FR-03 List by priority

Return the PENDING tasks that match a given priority.

- COMPLETE tasks are never returned.
- Tasks of any other priority are never returned.
- Results are ordered by due date, earliest first, with tasks that have no due date last, then by title (D-04).
- The result is a copy or safe abstraction. Changing it does not change stored tasks.

### FR-04 Get overdue tasks

Return all PENDING tasks whose due date is before the current time.

- Results are sorted by priority, HIGH first, then by due date, earliest first.
- Priority order follows severity (HIGH, MEDIUM, LOW), not alphabetical order.
- A due date exactly equal to the current time is not overdue (D-03).
- Tasks with no due date are never returned.
- COMPLETE tasks are never returned.
- The current time comes from an injected source, so the result can be verified at a fixed time.
- The result is a copy or safe abstraction. Changing it does not change stored tasks.

## Non-functional requirements

Section 5 sets four technical guardrails, each aimed at a common default AI mistake. The suggested checks are additions to the source.

| Requirement | What the source asks for | Suggested check |
| --- | --- | --- |
| NFR-01 Testability (injectable time) | No hardcoded `Date.now()` inside logic. Time is injectable so time-sensitive operations can be strictly verified. | Overdue tests run against a fixed, supplied time. |
| NFR-02 Input validation and integrity | Unexpected inputs or states are handled cleanly, including unique titles and requests for non-existent tasks. | Tests for a duplicate title and for completing an unknown title. |
| NFR-03 State encapsulation | Query methods return copies or safe abstractions and never leak internal collections. | Mutate a returned result, then confirm stored state is unchanged. |
| NFR-04 Logical rigor | Basic logic is verified, for example priority sorted by severity and not alphabetically. | A sort test that includes all three priorities. |

## Entry points

The operations are reached through two thin entry points that already exist in the scaffold. They carry no business rules of their own; all rules live in the core (D-08).

- A minimal web UI, for the internal demo.
- An HTTP API, for scripts, tools and agents.

## Out of scope

Sections 4 and 5 do not ask for any of the following, so this brief excludes them.

- Editing, renaming or deleting a task
- Statuses other than PENDING and COMPLETE, or priorities other than HIGH, MEDIUM and LOW
- Reopening a completed task
- UI or API features beyond the thin entry points above
- Storage technology and persistence (in-memory only)
- Multiple users, permissions or concurrent access. Tasks have no owner (D-09).

## Decisions

| ID | Question | Decision |
| --- | --- | --- |
| D-01 | Title rules | **Provisional, under discussion (see OQ-01).** Trimmed; empty rejected; uniqueness and lookup ignore case; stored as entered (after trimming). |
| D-02 | Completing an already COMPLETE task | Rejected cleanly; no state change. |
| D-03 | Due date exactly equal to the current time | Not overdue. "Before" means strictly earlier. |
| D-04 | List-by-priority ordering | Due date earliest first, tasks with no due date last, then title (case-insensitive A–Z). |
| D-05 | Invalid priority | Rejected with a validation message listing HIGH, MEDIUM and LOW. Exact uppercase values only. |
| D-06 | Due date format | ISO 8601 with an explicit offset (for example `2026-12-03T17:00:00Z` or `+01:00`). Date-only values are rejected. Comparisons use absolute time. |
| D-07 | Initial status | New tasks start as PENDING. |
| D-08 | "Handled cleanly" | The core raises typed errors (validation, not found, conflict). Entry points turn them into user messages and HTTP statuses (400, 404, 409). |
| D-09 | Ownership | Tasks have no owner. Every operation still receives a request context, so users can be added later without changing the operations. |
| D-10 | Overdue tie-break (same priority and due date) | **Provisional, under discussion (see OQ-03).** Title, case-insensitive A–Z. |
| D-11 | HTTP API style | Follows REST and OpenAPI conventions. Create and update requests always carry a JSON body. (Product owner, Dec 4, 2026.) |

## Open questions

**Decides:** the product owner with the peer engineers, on build day. The scaffold implements the provisional behaviour noted, chosen so each is a one-place change. The roadmap (§2) lists which delivery slice each question gates.

- [ ] **OQ-01 Title normalisation.** Current: trimmed, case-insensitive uniqueness. Proposal to discuss: derive a storage key by lowercasing and kebab-casing the title, while showing the title as entered. Points to settle:
  - Kebab-casing widens what counts as a duplicate ("buy milk", "Buy  Milk" and "buy-milk" become the same task). Is that what users expect?
  - Unicode: normalisation form, and locale-sensitive lowercasing (for example Turkish dotted and dotless i).
  - No translation service is needed either way. The key is computed from the title by one pure function and never shown to users.
- [ ] **OQ-02 Due dates in the past at creation.** Allowed for now. Similar products differ: one allows it, another does not. Decide based on the intended use case.
- [ ] **OQ-03 Overdue tie-break.** Title A–Z for now. Depends on user expectations; alternatives are creation order or most recently created.
- [ ] **OQ-04 Title maximum length.** No limit for now. Arguments for a limit:
  - Databases cap the size of indexed values, and title will carry a unique index (for example Postgres B-tree entries max out around 2.7 KB).
  - It guards against oversized payloads.
  - It keeps the UI layout predictable.

  In-memory lookup speed is not a strong argument: string hashing is cached per string, so long keys cost almost nothing in practice.

  Since the tech spec, a limit also matters for the API: very long titles can't be addressed in a URL (TECH-SPEC §8.1).
- [ ] **OQ-05 Titles that are exactly "." or "..".** Raised by TECH-SPEC §8.1. URL normalisation removes them, so such tasks can't be completed through the HTTP API (the UI is unaffected). Allowed for now as a documented limitation. Alternative: reject these titles at creation.

## Changelog

- **v0.3 (Dec 4, 2026):** Added D-11 (REST/OpenAPI convention, as stated by the product owner) and OQ-05 (raised by the tech spec). Named who decides open questions. No requirement changed.
- **v0.2 (Dec 3, 2026):** Recorded decisions D-01 to D-10 and open questions OQ-01 to OQ-04. Added the Entry points section and TBD sections for Users, Success measures and Timeline. Ownership excluded.
- **v0.1 (Dec 3, 2026):** Initial restatement of source sections 4 and 5.
