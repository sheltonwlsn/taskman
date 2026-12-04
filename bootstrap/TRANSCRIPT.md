# Bootstrap session transcript

The conversation in which the product owner and Claude (Claude Code) scaffolded this repo: stack and architecture interview, product brief, tech spec, CLAUDE.md stress tests, delivery roadmap, drift checks, harness and GitHub push. Dec 3 to 4, 2026; 19 prompts.

**How to read it**
- Each numbered section starts with a prompt from the product owner (quoted), followed by Claude's replies.
- **Actions** (commands run, files written or edited, subagents started) are collapsed under "N actions"; open them to see what was done.
- **📋 Subagent reports** (independent reviews, stress tests, drift checks) are collapsed; the review records in `docs/reviews/` hold the final dispositions.
- Left out: Claude's internal reasoning, raw tool output and system messages.
- Times are UTC. File paths are shown relative to the repo root.
- The export was taken at prompt 19; the commit and push of the export itself came after it.

## Contents

- [1. Kick-off: grill me on the stack and architecture](#1-kick-off-grill-me-on-the-stack-and-architecture)
- [2. Answers on stack, architecture and constraints](#2-answers-on-stack-architecture-and-constraints)
- [3. Create the .claude folder](#3-create-the-claude-folder)
- [4. Git init and first commit](#4-git-init-and-first-commit)
- [5. The five-step plan: brief, spec, stress test, roadmap, drift check](#5-the-five-step-plan-brief-spec-stress-test-roadmap-drift-check)
- [6. The product brief](#6-the-product-brief)
- [7. Decisions on the brief](#7-decisions-on-the-brief)
- [8. Commit step 1](#8-commit-step-1)
- [9. Answers for the tech spec](#9-answers-for-the-tech-spec)
- [10. Open questions wait for build day; finish the scaffold](#10-open-questions-wait-for-build-day-finish-the-scaffold)
- [11. Commit steps 2 to 5](#11-commit-steps-2-to-5)
- [12. Merge the product owner's CLAUDE.md](#12-merge-the-product-owners-claudemd)
- [13. Permission allowlist and concurrent e2e ports](#13-permission-allowlist-and-concurrent-e2e-ports)
- [14. Commit](#14-commit)
- [15. Drift check, then push to GitHub](#15-drift-check-then-push-to-github)
- [16. Fix drift findings #1 and #2](#16-fix-drift-findings-1-and-2)
- [17. Commit and push](#17-commit-and-push)
- [18. Close the session](#18-close-the-session)
- [19. Export the transcript](#19-export-the-transcript)

---

## 1. Kick-off: grill me on the stack and architecture

**🧑 Product owner** · <sub>2026-12-03 15:34 UTC</sub>

> We are building a task manager application/system. The goal os to create, manage and query tasks. Lets scaffold a NextJS app. 
>
> Before scaffolding the app. Grill me on the the stack and architecture. Here is my initial reasoning for building a frontend app instead of a fully fledged system design:
>
> * We want to ship fast and prove value
> * We want an iterative approach
> * I dont want a technically complex system but I do want to think about future scalability, portability and extensibility.

**🤖 Claude** · <sub>2026-12-03 15:34 UTC</sub>

Before we scaffold anything, here's where your reasoning is solid and where I'd push back. For each question I've put the default I'd pick, so "go with your default" is a valid answer.

#### First, a pushback on the framing

**"A frontend app instead of a full system" isn't really the choice in front of you.** Next.js is a full-stack framework. Once you pick it, you already have a server, an API layer and a deploy target. So the real question is what the first version does on the server:

- **(a) Nothing.** Tasks live in browser storage, and it's a clickable prototype.
- **(b) A thin backend.** Next.js talks to a real database, with no separate services.
- **(c) A separate API service** with Next.js as a client.

Your goals rule out (c) for now. (a) is the fastest, but if you ever want a second device, a second user or any sharing, you throw away the data layer. **My default is (b).** It costs maybe half a day more than (a) and doesn't paint you into a corner.

**There's a tension in your goals.** "Not technically complex" and "scalable, portable, extensible" pull against each other, because every one of those three words is an argument for adding abstraction. You can't hedge against everything. The useful question is which two or three boundaries we build in properly now, and what we deliberately skip.

#### The questions

##### 1. Who is the user?
- Just you? One person per account? Teams sharing tasks?
- Does v1 need sign-in at all?

This single answer drives the database design, auth and permissions. Moving from single-user to multi-tenant later is the most painful change on this list. **Default:** single-user accounts, but every table has a `userId` (or `workspaceId`) column from day one. It costs almost nothing now and saves a hard migration later.

##### 2. What does "query tasks" actually mean?
Your answer changes the database and the indexes:
- **Filter and sort** (status, due date, tag): any database handles this.
- **Full-text search** over titles and descriptions: Postgres can do it natively.
- **Plain-English questions** ("what's overdue for the Q1 launch?"): an LLM layer, and possibly embeddings later.
- **Saved views** like "My overdue high-priority tasks": a feature that needs its own table.

**Default:** filter and sort plus basic text search in v1, with the code shaped so the other two can be added.

##### 3. What does "prove value" mean, and to whom?
- An internal demo? A handful of real users? A paying customer?
- What would tell you it worked?

If it's a demo for stakeholders, I'd drop auth entirely and use a seeded database. If it's real users, auth and data durability are required from day one. "Ship fast" means different things in each case.

##### 4. What's in a task in v1?
Here's a strawman. Cut it down or add to it:
- **Core fields:** `title`, `description`, `status`, `priority`, `dueDate`, `tags`, `createdAt`, `updatedAt`, `completedAt`
- **Probably later:** subtasks, dependencies, recurrence, assignees, comments, attachments, projects

Status in particular needs a decision. A fixed list (`todo` / `in_progress` / `done`) is simple. Columns the user defines themselves, kanban-style, is a different data model. Which one?

##### 5. What does "portable" mean to you?
- Not locked to Vercel?
- Able to swap databases?
- Able to move the backend out of Next.js later?

These lead to different decisions. **My default:** Postgres through Drizzle, standard Node runtime (no Edge-only or Vercel-only features), and runs in Docker. That keeps the app deployable to Vercel, Railway, Fly or AWS without code changes.

##### 6. What does "extensible" mean, concretely?
- A mobile app? A CLI? Integrations (Slack, calendar)? Webhooks? AI agents creating tasks through an MCP server or API?

**This matters for architecture now.** Next.js Server Actions are convenient, but they aren't a public API. Anything other than your own web UI can't call them cleanly. **Proposal:** all task logic lives in a plain TypeScript domain layer (`lib/tasks/service.ts`) that knows nothing about Next.js. Server Actions and API route handlers are both thin wrappers around it. Any other surface you add later reuses that layer. This is the one abstraction I'd insist on.

##### 7. Do you need realtime, collaboration or offline support?
Even as a "maybe later", the answer changes things: optimistic UI patterns, sync conflicts, a websocket or pub/sub layer. **Default:** none in v1, with optimistic updates on the client.

##### 8. Who builds and maintains this?
- Just you? A team? People new to Next.js?

The App Router with React Server Components is powerful but has real learning costs, such as caching surprises and the server/client boundary. If others will contribute, simple conventions matter more than cleverness.

##### 9. Testing and quality bar for a "prove value" build?
**Default:**
- Zod schemas shared between forms and the server, so validation is written once.
- Unit tests for the domain layer only (cheap, high value).
- One Playwright smoke test for the main path.
- No UI component tests yet.

##### 10. Practical setup
- Scaffold in this directory (`dry-run1`)?
- Package manager: pnpm, npm or bun?
- Any existing design system, or shadcn/ui + Tailwind?

#### My strawman stack (so you have something to push against)

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router), TypeScript strict | Full-stack in one deploy |
| UI | Tailwind + shadcn/ui | Fast, and you own the component code |
| Validation | Zod | One schema for form, API and service |
| Database | Postgres (local via Docker; Neon or Supabase hosted) | Portable, full-text search built in, scales far |
| ORM | Drizzle | Thin and SQL-shaped, easy to leave later |
| Auth | Better Auth or Auth.js, **only if Q1/Q3 require it** | Not needed for a demo |
| Logic boundary | `lib/tasks/*` domain service; Server Actions and `/api/tasks` as thin adapters | Ready for an API, MCP or mobile client |
| Deploy | Vercel to start, no Vercel-only features | Can move to Docker anywhere |
| Tests | Vitest (domain layer), Playwright (one smoke test) | Cheap confidence |

**Deliberately skipped:** monorepo, microservices, queues, caching layer, event sourcing, GraphQL, state-management libraries.

Answer as many of these as you like, in any order. Questions 1, 2, 3 and 6 matter most, because they change the architecture rather than just the details.


---

## 2. Answers on stack, architecture and constraints

**🧑 Product owner** · <sub>2026-12-03 16:04 UTC</sub>

> Thats fair. My reasoning is as follows, for any system being built, we should always approach it in a way that is easy to iterate on top of, built for quality and lower the risk of technical debt. Hence y main requirements for scalable, portable and extensible. For example, if I decide to move the data layer from in memory to a database, that should be a simple migrationand cut over. My structure for this repo is therefore something hybrid to a Clean architecture codebase with presentation, application, infrastructure and domain separations. 
>
> To answer your questions:
>
> 1. Assume the user base is small but could scale in the future. We do not need auth and permissions now. Lets build for a single user today.
> 2. Lets not over think the query tasks now, we will build a proper spec and PR deliveries once we have a foundation
> 3. Assume its an internal demo and product. Our primary users will be internal. We can define the KPI's once we start working through the specs.
> 4. In v1, we have a basic data model. Lets work on this when we spec it out.
> 5. Portable is being able to swap db storage in our infrastructure layer without breaking our application. We should be able to move domain and application logic from NextJS frontend to a backend service easily for example. Lets avoid a database and choose in memory storage for this iteration.
> 6. Agree on your proposal. The abstract should be framework agnostic.
> 7. Agree on the recommendation here for optimistic updates. Lets keep it simple for now.
> 8. This points to the question of maintainability as well. Assume just me for now and some collaboration from 2 other engineers who will not touch the code. The repo and scaffold should be agentic friendly. I will soon attach a claude md file for you to pressure test.
> 9. Agree with the default. For testing, I do not want tests for the sake of it. Just a handful of high quality tests that could catch edge cases for the user journey. (This is what we will ideate on next for the spec)
> 10. Scaffold here, package manager should be pnpm. Lets go with simple tailwind for the UI. No frameworks.
>
>
> * Agree with most of the stack but I want to avoid a fully fledged database as I mentioned above. 
> * If we use in memory storage, we dont need drizzle. 
> * Skip auth completely but keep it in mind in our application layer.
> * Agree on the logic boundary. 
> * Deploy is no concern now but my preference would be docker. We can run locally for now.
> * Yes Vitest as well as Playright. I would later want to see e2e tests for our full reg and non reg test cases. None exist now ofc but always good to think about these. 
>
>
> Lets build a docs folder that contains an ARCHITECTURE.md. Our decisions for our system design will live there.

**🤖 Claude** · <sub>2026-12-03 16:05 UTC</sub>

<details><summary>2 actions</summary>

- Ran a command: List directory and check Node, pnpm, Next versions
- Ran a command: Inspect .claude folder and create-next-app options

</details>


---

## 3. Create the .claude folder

**🧑 Product owner** · <sub>2026-12-03 16:06 UTC</sub>

> create the .claude folder

**🤖 Claude** · <sub>2026-12-03 16:06 UTC</sub>

<details><summary>4 actions</summary>

- Read `.claude/settings.local.json`
- Wrote `.claude/settings.json`
- Ran a command: Scaffold Next.js app into scratchpad
- Ran a command: Copy scaffold into project, install, show config files

</details>

Next 16.5 turns on `cacheComponents` by default, which changes how dynamic data is rendered. Before writing any data-reading pages, I'll check the bundled docs that AGENTS.md points to.

<details><summary>4 actions</summary>

- Ran a command: List bundled Next docs and view layout files
- Ran a command: Read blocking-route doc and list app docs
- Ran a command: Read connection() and mutation docs
- Ran a command: Install zod, server-only, vitest, playwright

</details>

Now the layers, starting with domain (no dependencies at all).

<details><summary>3 actions</summary>

- Ran a command: Create layer directories and remove template SVGs
- Wrote `src/domain/shared/errors.ts`
- Wrote `src/domain/task/task.ts`

</details>

Application layer: ports, request context (the auth seam), and use cases.

<details><summary>10 actions</summary>

- Wrote `src/application/shared/request-context.ts`
- Wrote `src/application/shared/ports.ts`
- Wrote `src/application/task/task-repository.ts`
- Wrote `src/application/shared/parse-input.ts`
- Wrote `src/application/task/create-task.ts`
- Wrote `src/application/task/list-tasks.ts`
- Wrote `src/infrastructure/persistence/in-memory/in-memory-task-repository.ts`
- Wrote `src/infrastructure/system/system-clock.ts`
- Wrote `src/infrastructure/system/uuid-generator.ts`
- Wrote `src/composition/container.ts`

</details>

Presentation layer: the single-user context provider, error mapping, view models, the server action, and the components.

<details><summary>9 actions</summary>

- Wrote `src/presentation/shared/request-context.ts`
- Wrote `src/presentation/shared/errors.ts`
- Wrote `src/presentation/task/task-view.ts`
- Wrote `src/presentation/task/queries.ts`
- Wrote `src/presentation/task/actions.ts`
- Wrote `src/presentation/task/components/tasks-panel.tsx`
- Wrote `src/presentation/task/components/tasks-section.tsx`
- Wrote `src/app/page.tsx`
- Wrote `src/app/api/tasks/route.ts`

</details>

Tidying the template layout and CSS (dropping Google Fonts so builds don't need network access):

<details><summary>2 actions</summary>

- Wrote `src/app/layout.tsx`
- Wrote `src/app/globals.css`

</details>

Layer boundaries now get enforced by ESLint, so neither a person nor an agent can quietly import across layers.

<details><summary>9 actions</summary>

- Wrote `eslint.config.mjs`
- Ran a command: Run lint, then verify boundary rules catch violations
- Wrote `vitest.config.mts`
- Wrote `src/domain/task/task.test.ts`
- Wrote `src/infrastructure/persistence/task-repository.contract.ts`
- Wrote `src/infrastructure/persistence/in-memory/in-memory-task-repository.test.ts`
- Wrote `playwright.config.ts`
- Wrote `e2e/tasks.spec.ts`
- Ran a command: Add package scripts, gitignore entries, run unit tests

</details>

Unit tests pass. Next: lint, typecheck and a production build, then install Chromium for Playwright.

<details><summary>1 action</summary>

- Ran a command: Run lint, typecheck, and production build

</details>

Build is clean. `/` is a partial prerender: the shell is static and the task list streams per request, which is the behaviour we want. `/api/tasks` is dynamic. Now the e2e run:

<details><summary>3 actions</summary>

- Ran a command: Install Playwright Chromium and run e2e tests
- Edited `e2e/tasks.spec.ts`
- Ran a command: Re-run e2e tests and lint

</details>

Both e2e tests pass. I'll also hit the HTTP API directly to confirm it shares state and error handling with the UI:

<details><summary>8 actions</summary>

- Ran a command: Start prod server, exercise /api/tasks, stop server
- Wrote `src/domain/shared/errors.ts`
- Edited `src/presentation/shared/errors.ts`
- Edited `src/presentation/shared/errors.ts`
- Edited `src/presentation/shared/errors.ts`
- Edited `src/composition/container.ts`
- Edited `e2e/tasks.spec.ts`
- Ran a command: Run lint, typecheck, unit tests, then e2e

</details>

All green: lint, typecheck, 9 unit tests and 3 e2e tests, including the new regression test. Now the architecture doc.

<details><summary>3 actions</summary>

- Wrote `docs/ARCHITECTURE.md`
- Wrote `README.md`
- Ran a command: Final check run and list project files

</details>

The app is scaffolded in this folder. Lint, typecheck, 9 unit tests and 3 end-to-end tests all pass on a production build.

**`.claude/` folder:** it already existed with your personal `settings.local.json`, which I've now added to `.gitignore`. I added a shared [.claude/settings.json](.claude/settings.json) that gets committed. It lets agents run the project's check commands (`pnpm lint`, `pnpm test`, and so on) without prompting, and blocks them from reading `.env` files.

**Structure:**
- **`domain/`** — has no dependencies at all.
- **`application/`** — use cases and the storage interface.
- **`infrastructure/`** — the in-memory store.
- **`composition/`** — the one file that picks which storage backs the app.
- **`presentation/`**, **`app/`** — the only places Next.js appears.

ESLint enforces these boundaries. A wrong-direction import fails `pnpm lint`, including ones written as relative `../../` paths.

**Choices worth checking:**
- **Placeholder task.** There's a small working Task (title and status) with create and list, so the layers are proven end to end. It's marked as a placeholder until the spec defines the real model.
- **Auth seam.** Every use case receives the acting user, and every read is scoped to that user. Today one function always returns a fixed local user. Adding auth later means changing only that function.
- **Storage swap.** A shared test suite in [task-repository.contract.ts](src/infrastructure/persistence/task-repository.contract.ts) defines what any storage must do: keep users' tasks separate, sort newest first, and so on. A future database version is ready to replace in-memory storage when it passes that same suite unchanged.
- **Two ways in.** The UI uses Server Actions; external callers (scripts, agents, a future mobile app) use `/api/tasks`. Both call the same use cases.

**Two traps in Next 16.5:**
1. **Frozen data at build time.** With `cacheComponents` on (the new default), in-memory reads would run during the build and be baked into a static page. Reads now wait for a real request and stream in.
2. **A real bug I found and fixed.** Next.js bundles pages and API routes separately, so a blank title sent to the API returned **500 instead of 400**. The error check was comparing against a different copy of the error class. Error detection no longer depends on class identity, and an end-to-end test now covers this case.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the layer rules, request flows, step-by-step guides (adding a use case, swapping in a database, extracting a backend, adding auth), known limitations and 10 recorded decisions.

There's no `CLAUDE.md` yet; I'll pressure-test yours when you send it. Next.js generated an `AGENTS.md`, which `next dev` rewrites automatically, so leave it alone.


---

## 4. Git init and first commit

**🧑 Product owner** · <sub>2026-12-03 16:15 UTC</sub>

> Yes, init and commit

**🤖 Claude** · <sub>2026-12-03 16:15 UTC</sub>

<details><summary>1 action</summary>

- Ran a command: Initialise git repo on main and stage files

</details>

The staged files are correct. Your personal `settings.local.json`, build output, test results and env files are all excluded.

<details><summary>1 action</summary>

- Ran a command: Create initial commit and confirm clean tree

</details>

Git is set up on `main` and the scaffold is committed as `ce3fac3` ("Scaffold task manager with layered architecture"). The working tree is clean.

Your personal `.claude/settings.local.json`, build output, test results and env files were left out of the commit.

There's no remote yet, so nothing has been pushed. When you're ready, send over the CLAUDE.md for pressure-testing, or we can start on the spec.


---

## 5. The five-step plan: brief, spec, stress test, roadmap, drift check

**🧑 Product owner** · <sub>2026-12-03 18:53 UTC</sub>

> I've reviewed the code scaffold, and the architecture doc. We will iterate over it in due time. Lets create a task list for us to work through so we are prepared to iterate on the system. 
>
> 1. We will create a product brief and iterate on it with a list of requirements shortly. docs only
> 2. We will create a tech spec for the coming features. docs only
> 3. We will stress test my Claude.md against the two specs
> 4. From this specs we will create a PR deliveries roadmap based on the requirements (DO NOT IMPLEMENT and code). Earmarking what can be parallelised and fanned out to multi agent build workflow. 
> 5. We will do a drift check across all of our docs and the repo to make sure we have not strayed, overbuilt or missed requirements.
>
>
> These are the next steps. Again, we will not be building during this session. We are only scaffolding. 
>
> My last requirement is the following: any skills, subagents, instructions, memory etc that we identify as reusable for our harness should be created and contained in the repo.
>
> Approach the 5 tasks above iteratively and pose your questions to me. I will past the requirements (FC and non FC), guardrails and any other context as you require them for each step above.

**🤖 Claude** · <sub>2026-12-03 18:53 UTC</sub>

<details><summary>1 action</summary>

- Wrote `docs/WORKPLAN.md`

</details>

I've put the plan in [docs/WORKPLAN.md](docs/WORKPLAN.md). It lists each step's output file, what I need from you, and its status, and the same five steps are pinned in the task list.

I also added a requirement-ID convention: `FR-###` for functional, `NFR-###` for non-functional, `GR-###` for guardrails. Every spec section, roadmap PR and e2e test will cite the IDs it covers. That turns step 5 into a mechanical trace in both directions: a requirement with nothing behind it means we **missed** it, and something with no requirement behind it means we **overbuilt**.

**Harness assets, all kept in the repo.** I've identified these so far and will create each one at the step where we first need it:
- `CLAUDE.md` (step 3)
- a `spec-reviewer` subagent (step 2)
- a `pr-roadmap` skill (step 4)
- a `drift-check` skill (step 5)
- doc templates in `docs/templates/`

I'm deliberately not using my personal memory store. Anything worth remembering goes into the repo so your collaborators and their agents get it too.

#### Step 1: what I need for the product brief

Paste these in whatever shape they're in. I'll structure them, assign IDs and send back gaps and conflicts as questions.

1. **Problem.** Who struggles today, and with what? What do they use now?
2. **Users.** Which internal teams or roles, and roughly how many? You said single-user for now. Is that one shared instance or one per person?
3. **Functional requirements.** The raw list, with your priority on each if you have one.
4. **Non-functional requirements.** For example: performance, accessibility level, browsers or devices, data loss being acceptable (we're in-memory), security, observability.
5. **Guardrails.** Things the product or build must never do, both product rules and engineering rules.
6. **Success measures.** What makes the demo a success? A placeholder is fine if KPIs aren't defined yet.
7. **Explicitly out of scope** for this iteration.
8. **Timeline.** Is there a demo date or milestone that should shape the priorities?

Two quick choices as well:
- **Audience.** Your two collaborators won't touch code, so I'd write the brief in plain language and keep all technical detail for the tech spec. Agree?
- **Length.** A tight one-to-two-page brief with the requirements in tables, or something fuller?


---

## 6. The product brief

**🧑 Product owner** · <sub>2026-12-03 19:02 UTC</sub>

> @"~/Downloads/Task Manager Product Brief.md"
> This is the brief. (Also put this file in our docs folder)

> 📎 *Attached file: `Task Manager Product Brief.md`*

**🤖 Claude** · <sub>2026-12-03 19:02 UTC</sub>

<details><summary>2 actions</summary>

- Ran a command: Copy the product brief into docs/product
- Edited `docs/WORKPLAN.md`

</details>

I've copied the brief unchanged to [docs/product/BRIEF.md](docs/product/BRIEF.md) and switched the workplan to its `FR-##`/`NFR-##` ID format. I read it against what we've already scaffolded. One scope conflict needs your call before anything else, then the open questions, each with my recommendation.

#### A. Scope conflict: the brief and the scaffold disagree

The brief puts **"a user interface or an API surface"**, **storage** and **multiple users** out of scope. The scaffold has all three: a UI, `/api/tasks`, and per-owner scoping (ADR-004). Left as is, the step 5 drift check will flag all of it as overbuilt.

1. **UI and API.** My recommendation is to keep them as a thin demo shell over the core and record that in the brief. That matches your earlier "internal demo" goal. The alternatives are to drop them so we deliver the core and tests only, or to add UI requirements (FR-05+) so they're actually specified.
2. **Per-owner scoping.** I'd keep the `RequestContext` parameter on use cases, since it costs nothing and preserves the auth seam. I'd remove `ownerId` from the Task and the repository until a requirement asks for it, and amend ADR-004 to match.
3. **Source document.** The brief restates sections 4 and 5 of a source document. Can you paste those sections? I'd store them at `docs/product/SOURCE.md`. Then the drift check can verify the brief against its source instead of trusting the restatement.

#### B. The model changes the placeholder will need (no decision needed, just confirming)

These go into the tech spec and get built in the roadmap PRs, not now:
- **Identifier.** Title becomes the identifier, so the UUID `id` goes away.
- **Statuses.** `todo`/`done` become `PENDING`/`COMPLETE`, and `priority` is added.
- **Timestamps.** `createdAt`/`updatedAt` aren't in the brief. I'd remove them, as long as question 8 below settles tie-breaks another way.
- **Title length.** The 200-character limit isn't in the brief either. Should we keep it as an integrity cap under NFR-02, or drop it?

#### C. The brief's open questions, with my recommendations

| # | Question | Recommendation | Why |
|---|---|---|---|
| 4 | Title rules | Trim the title, and reject it if it's empty after trimming. Uniqueness and lookup ignore case. Store the title as entered, after trimming. | Stops "Buy milk" and "buy milk" existing side by side. Completing a task by title then can't miss on capitalisation. |
| 5 | Completing a task that's already COMPLETE | Reject with an `ALREADY_COMPLETE` error and change nothing. | This is the explicit, testable reading of NFR-02 ("unexpected states handled cleanly"). |
| 6 | Due date in the past at creation | Allow it. | Logging a task you're already late on is realistic, and tests use an injected clock anyway. |
| 7 | Due date exactly equal to now | Not overdue: use a strict `<` comparison. | It's the literal reading of "before". This boundary gets its own test. |
| 8 | Overdue tie-break (same priority and due date) | Title, A to Z, ignoring case. | Titles are unique, so the order is always deterministic, without adding an attribute. |
| 9 | Ordering for list by priority | Due date earliest first, tasks with no due date last, then title. | Consistent with overdue, and deterministic. |
| 10 | Invalid priority | A validation error listing the allowed values. Accept exact `HIGH`/`MEDIUM`/`LOW` only. | Strict input. Normalising case would be a silent guess. |
| 11 | "Handled cleanly": raised error or returned result? | The core raises typed errors (`ValidationError`, `NotFoundError`, plus a new `ConflictError` for duplicates and already-complete). The UI and API convert them into results and status codes (400, 404, 409). | This is already how the architecture works, so it stays consistent. |

#### D. Two gaps I'd add to the open questions

- **12. Due date format and timezone.** I'd require ISO 8601 with an explicit offset (for example `2026-12-03T17:00:00Z`) and compare instants in UTC. A date-only value like `2026-12-03` would be rejected, because "overdue at midnight in which timezone?" is a classic bug.
- **13. Brief scope.** The brief has no users, success measures or timeline. Is it deliberately limited to the source, or should I add short sections for them?

You can answer with something like "agree with all, except 5 should be a no-op". Once I have your answers, I'll write them into the brief: open questions become decisions, and the scope note gets added. That closes step 1.


---

## 7. Decisions on the brief

**🧑 Product owner** · <sub>2026-12-03 22:39 UTC</sub>

> Decisions on 
> A. scope. 
>
> 1. Lets keep them as initial entry points.
> 2. Agree with your recommendation, again I want to make it as scalable as possible without over designing. The auth seam is cheap to do but lets remove ownerId as its out of scope.
> 3. I prefer to keep the source out of this session to avoid context pollution. 
>
>
> B. Do it now, the data model should be part of the scaffold. On title, lets drop it but keep it as an open question because there are good points on why we should limit characters, for example; having long map keys will reduce performance as I believe built in methods for object key operations can be slow as we look for equality. This is just from memory so I may be wrong on the reasoning.
>
> C. Open questions.
>
> 4. agree, Open topic for discussion with engineers tomorrow. I think we should also force keys to be lower case at commit time and replace white space with kebab case for keys. This introduces another complexity because we may need a translation service that converts between what the user sees and what the data repository stores.
> 5. Agree
> 6. Open question on use case, looking at competitor solutions (google calendar vs Slack) one allows it, the other does not.
> 7. Agree
> 8. Agree but I would want to discuss this one because it would depend on user expectation
> 9. Agree
> 10. Agree as well
> 11. Agree we have designed for this in our scaffold.
>
>
> D. on the gaps
>
> 13. Very nice catch, agree on that one.
> 14. Add the sections as TBD.

**🤖 Claude** · <sub>2026-12-03 22:40 UTC</sub>

<details><summary>5 actions</summary>

- Wrote `docs/product/BRIEF.md`
- Edited `src/domain/shared/errors.ts`
- Edited `src/domain/shared/errors.ts`
- Wrote `src/domain/task/task.ts`
- Wrote `src/domain/task/task.test.ts`

</details>

Application layer: the repository is now keyed by title, `IdGenerator` is removed (the title is the identity), and the input schema enforces D-05 and D-06.

<details><summary>6 actions</summary>

- Wrote `src/application/task/task-repository.ts`
- Wrote `src/application/shared/ports.ts`
- Wrote `src/application/shared/request-context.ts`
- Wrote `src/application/task/create-task.ts`
- Wrote `src/application/task/list-tasks.ts`
- Wrote `src/application/task/create-task.test.ts`

</details>

Infrastructure and composition next:

<details><summary>4 actions</summary>

- Wrote `src/infrastructure/persistence/in-memory/in-memory-task-repository.ts`
- Wrote `src/infrastructure/persistence/task-repository.contract.ts`
- Ran a command: Remove the now-unused UUID generator
- Wrote `src/composition/container.ts`

</details>

Presentation: the view model, 409 mapping, and the form now take priority and an optional due date.

<details><summary>5 actions</summary>

- Edited `src/presentation/shared/errors.ts`
- Edited `src/presentation/shared/errors.ts`
- Wrote `src/presentation/shared/request-context.ts`
- Wrote `src/presentation/task/task-view.ts`
- Wrote `src/presentation/task/components/tasks-panel.tsx`

</details>

Now the e2e journeys, updated for the new model and with a duplicate-title case (FR-01):

<details><summary>4 actions</summary>

- Wrote `e2e/tasks.spec.ts`
- Ran a command: Check for stale references, then lint, typecheck, unit tests
- Edited `eslint.config.mjs`
- Ran a command: Re-run lint and the e2e suite

</details>

All green: 19 unit and contract tests, 3 e2e tests (now including the duplicate-title → 409 case), plus lint and typecheck. Now bringing ARCHITECTURE.md in line with the code.

<details><summary>13 actions</summary>

- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`
- Edited `docs/ARCHITECTURE.md`

</details>

A few smaller updates: the README API table, the workplan status, and a sweep of the docs for stale terms.

<details><summary>3 actions</summary>

- Edited `README.md`
- Edited `docs/WORKPLAN.md`
- Ran a command: Sweep for stale terms, rerun checks, show changed files

</details>

Step 1 is done. The brief is at v0.2, the scaffold uses the real Task model, and all checks pass: 19 unit and contract tests, 3 e2e tests, lint and typecheck.

**Brief changes ([BRIEF.md](docs/product/BRIEF.md)):**
- Your answers are recorded as decisions **D-01 to D-10**. The two you want to discuss with the engineers, title rules and the overdue tie-break, are marked provisional.
- They're linked to four open questions, **OQ-01 to OQ-04**.
- I added an "Entry points" section that keeps the UI and API as thin entry points. Users, Success measures and Timeline are there as TBD.

**Scaffold changes:**
- **The task now has exactly the brief's four attributes:** title, priority, due date and status. I removed the UUID, `ownerId`, the timestamps and the 200-character cap.
- **Every title comparison goes through one function, `toTaskKey()`.** Today it trims and lowercases. Your kebab-case proposal (OQ-01) would be a change to that one function, with no translation service: the title is shown as entered and the key is computed from it.
- **Duplicate titles are rejected (FR-01).** Storage refuses a duplicate in a single atomic step and returns 409. That rule is part of title-as-identity, so I built it now; leaving it out would let a create silently overwrite an existing task.
- **Not built:** complete, list by priority and overdue (FR-02 to FR-04). Those stay for the roadmap.
- **New tests** cover the date formats that commonly cause bugs (offsets, date-only values, `high` vs `HIGH`) and the duplicate-title 409.
- **ARCHITECTURE.md** is updated to match: amended ADR-004, and new ADR-011 (title as identity) and ADR-012 (due dates as absolute instants).

**On your map-key reasoning (OQ-04):** the instinct to cap titles is right, but not because of lookup speed. JavaScript engines hash a string once and cache the result, so long keys cost almost nothing in memory. The strong arguments are that databases limit the size of indexed values (Postgres around 2.7 KB, and title will carry a unique index), and that a cap guards against oversized payloads. I've written that into OQ-04 for the engineers.

#### Step 2: tech spec questions

1. **Format.** I'd write one `docs/specs/TECH-SPEC.md` with a self-contained section per requirement. Any one section can then go to a single agent in the multi-agent build. Or would you prefer one file per feature?
2. **Entry-point scope for FR-02 to FR-04.** I'd add API endpoints for all three. In the UI: a Complete button, a priority filter and an Overdue view. Is that the right amount, or API only for now?
3. **API shape.** I'd use `POST /api/tasks/complete` with `{ title }` in the body, rather than putting the title in the URL. Arbitrary titles containing slashes, `%` or odd casing make URLs fragile. Queries would be `GET /api/tasks?priority=HIGH` and `GET /api/tasks/overdue`.
4. **Time in e2e tests.** I'd keep fixed-clock checks in unit tests (NFR-01). E2E would use due dates far in the past or future, so there's no test-only time override in production code. The alternative is a clock override switched on by an environment variable, used only in test runs. Which do you want?
5. **Test matrices.** Each FR section would map every acceptance criterion and decision to a named test at the right level, and the drift check would use those mappings. Agree?
6. **Harness.** I'll create the `spec-reviewer` subagent in `.claude/agents/` during this step and run it against the finished spec. OK?


---

## 8. Commit step 1

**🧑 Product owner** · <sub>2026-12-03 22:44 UTC</sub>

> Commit the working tree changes with a sensible message.

**🤖 Claude** · <sub>2026-12-03 22:44 UTC</sub>

<details><summary>1 action</summary>

- Ran a command: Stage all changes and commit step 1

</details>

I've committed step 1 on `main` as `10280a7` ("Apply product brief task model and record step 1 decisions"), and the working tree is clean. The commit message lists the doc changes and the scaffold changes separately.

Step 2, the tech spec, is ready to start once you've answered my six questions from last time: the spec's format, how much UI and API to add for FR-02 to FR-04, the API shape, how e2e tests handle time, the per-requirement test tables, and the `spec-reviewer` subagent.


---

## 9. Answers for the tech spec

**🧑 Product owner** · <sub>2026-12-03 23:02 UTC</sub>

> For the tech spec. 
>
> 1. My primary concern is pros vs cons, trade-offs for different solutions and approaches. The features are small enough that they dont warrant a separate spec so I agree with your recommendation.
> 2. I want the UI as well so add both entry points.
> 3. I agree. We should follow conventions for a REST open api standard. CU methods should always carry a body in the request.
> 4.  Agree on set dates for e2e. 
> 5. Agree.
> 6. Agree as well.

**🤖 Claude** · <sub>2026-12-03 23:04 UTC</sub>

<details><summary>2 actions</summary>

- Ran a command: Check Next docs on route precedence, encoding, searchParams
- Wrote `docs/specs/TECH-SPEC.md`

</details>

Now the OpenAPI 3.1 contract, which is the machine-readable version of §8:

<details><summary>6 actions</summary>

- Wrote `docs/specs/openapi.yaml`
- Ran a command: Validate the OpenAPI document with Redocly lint
- Wrote `.claude/agents/spec-reviewer.md`
- Wrote `docs/templates/tech-spec.md`
- Wrote `docs/templates/product-brief.md`
- Started a subagent (general-purpose): Independent tech spec review

</details>

While the review runs, I'll update the workplan, which doesn't touch any file the reviewer reads for the spec.

<details><summary>2 actions</summary>

- Edited `docs/WORKPLAN.md`
- Edited `docs/WORKPLAN.md`

</details>

The spec review is still running. I'll fold its findings into the spec when it reports back, then hand the trade-offs to you for sign-off.

The review is thorough: 22 findings, none of them blockers. Before folding them in, I'll spot-check the claims that depend on facts outside the docs.

<details><summary>1 action</summary>

- Ran a command: Verify reviewer's cited Next docs and Zod strip behaviour

</details>

<details><summary>📋 Subagent report: Independent tech spec review</summary>

READY WITH FIXES

| # | Severity | Check | Location | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Major | 1 Coverage, 5 Testability | TECH-SPEC §10.3 (lines 325-329) vs §6 | FR-03 has no happy-path test through either entry point. The only e2e rows are invalid priority and an unsupported combination. Nothing checks that `GET /api/tasks?status=PENDING&priority=HIGH` filters and sorts, or that `/?view=priority&priority=HIGH` renders that list. FR-02 and FR-04 both have UI and API e2e rows. The brief requires both entry points, and ARCHITECTURE "Testing strategy" lists "API/UI parity" as an e2e purpose. | Add an e2e row for FR-03 covering both the API and the UI: unique tasks with mixed dates and no date, checked for relative order, plus one COMPLETE task and one task of a different priority that must be absent. |
| 2 | Major | 6 Risks, 5 Testability | §12 line 358 (OQ-02 row), §10.1 line 303 | The whole FR-04 e2e strategy (fixed dates, no test clock) depends on creating a task due in 2000. If OQ-02 rejects past due dates at creation, an overdue task can no longer be created through either entry point, and the FR-04 UI and API e2e tests can't be written without a test clock, which the product owner has ruled out. The risk table calls this "one rule in `createTask`". That also understates the work: the rule needs "now", so `createTask` and the FR-01 use case would need the Clock (NFR-01). | Record this dependency in §12. Say what the e2e strategy becomes if OQ-02 says "reject": for example, an e2e-only seeding path, or accepting that FR-04 e2e can't exist. Raise OQ-02 with the product owner before sign-off. |
| 3 | Major | 3 Contradictions | §8.4 line 266 vs §4 lines 149-152; `src/application/task/create-task.ts:11` | §8.4 says unknown fields return 400. Today `createTaskInput` is `z.object(...)`, which in Zod 4 strips unknown keys (zod `schemas.d.ts:530` returns `$strip`). So `POST /api/tasks` with an extra field currently returns 201. That is an FR-01 behaviour change, also visible through the Server Action, and §4 ("deltas only") doesn't list it. No test row covers it either. Unrecognised-key issues have an empty path, so `parseInput` files them under `"_"` (`parse-input.ts:14`), and the Problem `errors` map would show `"_"`. | Add "switch to `z.strictObject`" to the §4 deltas and to the matrix. Decide what key unknown-field errors use in `errors`. |
| 4 | Major | 4 Trade-offs, 5 Testability | §9.3 TD-11 (lines 287-295), §10.3 line 338 | (a) The recommended option (ISO string first, local time after mount) is the `useEffect` workaround that the bundled guide calls out as causing a visible flash (`node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md:12,53`). The documented fix, an inline script plus `suppressHydrationWarning` on `<time>` (same file, lines 57-207), is missing as an option. (b) In option A, `suppressHydrationWarning` does nothing: if the first client render outputs the same ISO string, nothing mismatches. (c) "The two differ" is only true when the server and browser time zone or locale differ. Playwright and `next start` run on the same machine (`playwright.config.ts`), so the planned "no hydration errors" test passes without the fix. | Add the inline-script option and fix A's description. Make the test pin `timezoneId` and `locale` (`test.use`) to values that differ from the server's. |
| 5 | Major | 6 Edge cases, 4 Trade-offs | §8.1 TD-05 (lines 226-229), §12 line 356 | Some valid tasks can't be completed through `PATCH /api/tasks/{title}`, and the spec doesn't mention it. (a) Titles `.` and `..`: `encodeURIComponent` leaves dots alone, and the WHATWG URL parser also treats `%2e`/`%2e%2e` as dot segments, so clients normalise the URL to `/api/tasks` or `/api/`. (b) Long titles: OQ-04 sets no limit, but Node rejects request lines and headers above about 16 KiB with 431. Percent-encoding makes non-ASCII titles 3 to 9 times longer. (c) An unencoded `/` matches no route, so the client gets Next's HTML 404, not a Problem body. (d) Malformed percent-escapes have no defined error mapping. | Add these to the TD-05 cons and to §12. Say that OQ-04 now matters for the API, add e2e cases for `..` and a long title, or state that they're accepted limitations. |
| 6 | Major | 3 Contradictions (ARCHITECTURE), 4 Trade-offs | §10.2 TD-10 (lines 306-311) vs ARCHITECTURE.md:49 and ADR-002 (line 202) | ARCHITECTURE says "If a rule blocks you… add a port; don't loosen the rule", and ADR-002 says "Never loosen without a new ADR". TD-10 recommends loosening the boundary and leaves out an option that loosens nothing: put use-case tests where the import is already allowed (for example `src/composition/**/*.test.ts`, built with the real in-memory repository), or export the in-memory repository as a fixture from the contract module. | Add that option. If B stays, record it as an ADR that explicitly amends ADR-002. |
| 7 | Major | 9 Implementability | §11 (lines 342-350) | (a) After the split, FR-03 and FR-04 both need `ordering.ts` (`compareByDueDateNullsLast` and `compareByTitleKey` are shared), so they collide unless the comparators go into the foundation change. Where `isOverdue` lives isn't stated. (b) Several files touched by more than one FR are missing from the table: `presentation/task/queries.ts` (FR-03, FR-04), `presentation/task/actions.ts` (FR-02), `app/page.tsx` (it must read `searchParams` for TD-09; today it reads none, `page.tsx:4`), `presentation/shared/errors.ts` (TD-07), `eslint.config.mjs` (TD-08, TD-10) and the new `app/api/tasks/[title]/route.ts`. (c) Dependencies between FRs aren't stated: the FR-04 e2e step "completing it removes it" (line 336) needs FR-02, and FR-03 fixtures need COMPLETE tasks. | Put all comparators and `isOverdue` in the foundation change, add the missing rows, and add an FR dependency note for step 4. |
| 8 | Minor | 5 Testability, 1 Coverage | §5 table (lines 163-170), §8.4 lines 266-268, §8.2 line 239 vs §10.3 | Specified API behaviours with no matrix row: a PATCH with an extra field returns 400, `status` other than COMPLETE returns 400, a wrong Content-Type returns 415, and an unknown query parameter returns 400. Also, the D-05 rule that the message lists HIGH, MEDIUM and LOW is not asserted (line 327 checks only for `400`). | Add rows for these, or drop the behaviours (see #9). |
| 9 | Minor | 2 Overbuild, 3 Consistency | §8.4 line 268; §8 table line 217; openapi.yaml:96 | Media-type checking (415) applies to PATCH only. POST still accepts any Content-Type (`route.ts:25`). No requirement asks for 415, and D-08 lists 400, 404 and 409. It adds two accepted media types, an error code (`UNSUPPORTED_MEDIA_TYPE`, openapi.yaml:156) that ARCHITECTURE's error model doesn't have, and a code path in presentation. The §8 table also leaves 415 out while §8.4 and openapi include it. Behaviour for parameters (`application/json; charset=utf-8`) and for a missing Content-Type isn't defined. | Either drop 415 and accept JSON bodies whatever the Content-Type, or apply it to both write methods and specify how parameters and a missing header are handled. Keep the §8 table in sync. |
| 10 | Minor | 4 Trade-offs | §3.1 TD-02 option C (line 82) | "Trivial to reproduce in SQL" isn't accurate. JS compares UTF-16 code units, while Postgres `COLLATE "C"` compares bytes, which follows code-point order. The two disagree for characters outside the BMP (emoji) versus U+E000-U+FFFF. JS `toLowerCase` and SQL `lower()` also differ. A con is missing too: the sort order is tied to `toTaskKey`, so if OQ-01 adopts kebab-case keys, D-04 ordering changes without anyone noticing. | Correct the claim and add the OQ-01 coupling as a con. |
| 11 | Minor | 4 Trade-offs | §3.4 TD-08 con (line 135) | "The core has no such libraries (ADR-006)" is wrong: ADR-006 puts Zod in `application/`. The rule also misses `Date()` called without `new` and `performance.now()`. | Correct the wording and extend the banned list. |
| 12 | Minor | 9 Implementability, 7 Architecture | §5 "API" (line 161), §11 line 347 | The spec doesn't say where the PATCH body schema (strict `{status: "COMPLETE"}`) and the TD-06 query-combination parsing live. The use case input is `{ title }`, so the body is validated in `app/` or `presentation/`. Raising a `ValidationError` there means importing a value from the domain, while ARCHITECTURE line 47 allows only domain types. Two implementers would choose differently. | Name the module and layer that holds the transport schemas, and how they produce Problem errors. |
| 13 | Minor | 6 Edge cases | §8.2 TD-06, openapi.yaml:29-41 | Undefined: repeated parameters (`priority=HIGH&priority=LOW`), empty values (`overdue=`), case variants (`overdue=TRUE`, `status=pending`). On the UI side, `/?view=priority` without `priority`, an invalid `priority` in the URL, and an unknown `view` are also undefined. | State the rule: for example, repeats and anything not exactly matching return 400 in the API, and the UI falls back to `view=all` or shows the D-05 message. |
| 14 | Minor | 6 Edge cases (UI) | §9.2 "Create: unchanged" (line 282) | Today's optimistic create appends to the end of the list (`tasks-panel.tsx:25-28`). In the priority or overdue view, a new task briefly shows up in a view it may not belong to, and out of sort order, until `refresh()` runs. | Say what create does in filtered views (no optimistic append, or only on `view=all`). |
| 15 | Minor | 8 Contract | openapi.yaml:42-96 | No `500` response is documented, although `INTERNAL_ERROR` is in the `code` enum and ARCHITECTURE maps unknown errors to 500. | Add a shared `InternalError` response to every operation. |
| 16 | Minor | 3 Contradictions | §3.2 line 111 | "If the key changes, the adapter rejects it" doesn't name the error, so the status code and the contract-test assertion are undefined. | Name it (for example a plain `Error`, which maps to 500 as a programming error) and pin it in the contract case. |
| 17 | Minor | 4 Trade-offs | §8.1 TD-05 cons (line 226) | "The Next.js docs don't say how `%2F` is handled" overstates it. The bundled `route-go.md:117-126` shows `/blog/a%2Fb/c` keeping `a/b` as one segment, and `adapters/invoking-entrypoints.md:107` covers encoded `/`. Neither covers TS route handlers, so the e2e check is still needed. | Cite these as partial evidence and keep the e2e test. |
| 18 | Nit | 1 Traceability | §10.3 lines 337-338 | The TD-07 and TD-11 rows have no FR or NFR ID, so the WORKPLAN drift check will flag them as overbuilt. Malformed JSON belongs under NFR-02. TD-11 traces to no requirement. | Tag the malformed-JSON row NFR-02. Label TD-11 as a defect fix under "Entry points". |
| 19 | Nit | 3 Consistency | §13 line 365 | The spec says "these follow the brief" for pagination and for a `GET` of a single task, but the brief's out-of-scope list names neither. They're only implied by "beyond the thin entry points". | Change the wording to say they're the spec's own exclusions. |
| 20 | Nit | 3 Consistency | `src/domain/task/task.ts:8` vs TD-01 | The code comment says "Sort by index", which contradicts TD-01's recommendation. | Update the comment in the foundation change. |
| 21 | Nit | 1 Traceability | header line 7 vs body | D-08 (error mapping) and D-09 (request context) are claimed in the header but never cited in the sections that implement them (§8.3, §5-§7 `ctx`). | Cite them. |
| 22 | Nit | 9 Clarity | §5 UI line 174 | "Reverts on `404` or `409`": the Server Action returns `ActionResult` codes, not HTTP statuses. | Say `NOT_FOUND` / `CONFLICT`. |

Check results with no findings:
- Check 7 (architecture conformance): domain additions are pure, and time enters only through the Clock port (§3.4). The only issue is the TD-10 exception (#6).
- Check 8 (contract validity): openapi.yaml parses as YAML. Every `$ref` resolves (Priority, Status, Task, TaskCollection, CreateTaskRequest, CompleteTaskRequest, Problem, and the BadRequest, NotFound, Conflict and UnsupportedMediaType responses). Every `required` list is a subset of its `properties`. The 3.1 constructs (`type: [string, "null"]`, `const`) are valid. Paths and methods match the §8 table, apart from #9 and #15.

**Questions for the product owner**
- OQ-02: if past due dates are rejected at creation, which do you prefer: e2e coverage of FR-04 through a test-only seeding route, or dropping FR-04 e2e coverage? You've ruled out a test clock (#2).
- Do you want strict 415 media-type checking, or is accepting any JSON body acceptable (#9)?
- Is it acceptable that tasks titled `.`, `..` or very long titles can be completed only from the UI? If not, OQ-04 needs a maximum length (#5).

**Verified claims**
- FR-01 is built: `create-task.ts`, the contract test and the e2e tests exist. The repository returns copies (`structuredClone`, `in-memory-task-repository.ts:18,22`; contract test line 41).
- The Clock port exists and isn't wired in (`ports.ts`, `system-clock.ts`, comment at `container.ts:12-13`).
- `TasksPanel` calls `toLocaleString()` during render (`tasks-panel.tsx:148`).
- The current API returns `{ data }` and `{ error }`, so TD-07 does change FR-01 and breaks the assertions at `e2e/tasks.spec.ts:52,64`. Malformed JSON on POST already returns 400 (`route.ts:25`).
- Route handlers support PATCH, and unsupported methods return 405 (`docs/app/getting-started/route-handlers.md:43`), which supports the 405 claim in TD-06 option B. I couldn't find the "static segments take precedence" claim stated in the bundled docs. It doesn't matter, because option B is rejected.
- `params` and `searchParams` are Promises and request-time data, and with Cache Components the place they're read determines how much of the page prerenders (`route.md:82`, `page.md:117-120`, `dynamic-routes.md:155`). This supports TD-09's Suspense note.
- `refresh()` can only be called from Server Actions (`functions/refresh.md:13`), which matches how §9.2 uses it.
- ADR-001 to ADR-012 exist. The brief has D-01 to D-10 and OQ-01 to OQ-04, as the spec cites.

</details>

<details><summary>1 action</summary>

- Wrote `docs/specs/TECH-SPEC.md`

</details>

Now the OpenAPI file: remove 415, add 500 to every operation, and spell out the parameter rules and URL addressing limits.

<details><summary>10 actions</summary>

- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Edited `docs/specs/openapi.yaml`
- Ran a command: Check no stale 415 references and every $ref resolves

</details>

All references resolve and nothing still mentions 415. Next, the ARCHITECTURE.md table fix and the review record:

<details><summary>4 actions</summary>

- Edited `docs/ARCHITECTURE.md`
- Wrote `docs/reviews/tech-spec-review-v0.1.md`
- Edited `docs/WORKPLAN.md`
- Ran a command: Confirm lint still clean and list changed files

</details>

The tech spec is at v0.2 and ready for your sign-off. A fresh agent reviewed v0.1 independently, and I took its findings into the rewrite.

**Files added:**
- [docs/specs/TECH-SPEC.md](docs/specs/TECH-SPEC.md): one section per requirement. Every choice with real alternatives is written up as a technical decision (TD-01 to TD-12) with pros, cons and a recommendation, summarised in a table in §2.
- [docs/specs/openapi.yaml](docs/specs/openapi.yaml): an OpenAPI 3.1 version of the API contract. Following your REST rule, create and update requests always carry a body: `POST /api/tasks`, and `PATCH /api/tasks/{title}` with `{"status":"COMPLETE"}`.
- [.claude/agents/spec-reviewer.md](.claude/agents/spec-reviewer.md): the reusable read-only reviewer, plus brief and spec templates in `docs/templates/`.
- [docs/reviews/tech-spec-review-v0.1.md](docs/reviews/tech-spec-review-v0.1.md): every review finding and what I did with it.

**What the review changed.** It found 22 issues, none blocking. I checked its claims that depend on outside facts before acting, and 21 are now fixed in the spec. The one left (an out-of-date code comment) waits for the first code change, since this step is docs only. The ones worth knowing about:
- **A latent bug in today's code.** Unknown fields on create are silently dropped, so a request with an extra field returns 201. The spec makes that a 400 (NFR-02).
- **A real hydration bug in the UI.** Showing local time breaks when the server and browser are in different timezones, and no current test would catch it. I'd recommended a fix that causes a visible flash; v0.2 recommends the inline-script approach from the Next.js docs, with a test that pins a different timezone.
- **Some titles can't be reached by URL.** Titles that are exactly `.` or `..`, very long titles, and titles containing `/` (unconfirmed) can't be completed through `PATCH /api/tasks/{title}`. These are now documented limits. The UI isn't affected, because it sends the title in the request body.
- **No lint exception for tests.** v0.1 would have loosened a layer boundary for tests. v0.2 puts those tests in `composition/`, where the import is already allowed, so no rule changes.
- **Plan for parallel work (§11).** One shared foundation change comes first: shared sorting code, the new error format, splitting the UI component, and lint rules. After that, FR-02, FR-03 and FR-04 can be built in parallel without touching the same files.

**Three product questions before you sign off:**
1. **OQ-02 decides whether FR-04 can be tested end to end.** If past due dates are rejected when a task is created, no overdue task can be created through the UI or API. Since a test clock is ruled out, that leaves a seeding path that exists only in test builds, or covering FR-04 with lower-level tests only.
2. **Proposed new OQ-05.** Should titles that are exactly `.` or `..` be rejected when a task is created? If you agree, I'll add it to the brief.
3. **OQ-04 now affects the API.** A title limit of around 1,000 characters would remove the long-title problem.

Two things I couldn't do:
- I couldn't run an automatic OpenAPI validator, because downloading one was blocked. I checked the file by hand instead: every reference resolves, and the reviewer read it as valid 3.1.
- Nothing from this step is committed yet.


---

## 10. Open questions wait for build day; finish the scaffold

**🧑 Product owner** · <sub>2026-12-03 23:36 UTC</sub>

> Leave the open questions to answer tomorrow at build time with our peer engineers. Lets complete the repo and project scaffold.

**🤖 Claude** · <sub>2026-12-03 23:37 UTC</sub>

<details><summary>5 actions</summary>

- Edited `docs/specs/TECH-SPEC.md`
- Edited `docs/WORKPLAN.md`
- Wrote `CLAUDE.md`
- Wrote `.claude/agents/claude-md-stress-tester.md`
- Ran a command: Check CLAUDE.md length and that the import doesn't break checks

</details>

The draft CLAUDE.md refers to the roadmap and to skills that don't exist yet, so a stress test now would mostly report missing files. I'll write the step 4 assets first, then run the stress test.

<details><summary>5 actions</summary>

- Wrote `.claude/skills/pr-roadmap/SKILL.md`
- Wrote `docs/templates/pr-slice.md`
- Wrote `.claude/agents/slice-builder.md`
- Ran a command: Add a GitHub pull request template with a traceability checklist
- Wrote `docs/roadmap/DELIVERY-ROADMAP.md`

</details>

Applying the three parallel-safety adjustments to the spec, CLAUDE.md, the slice-builder agent and the PR template:

<details><summary>7 actions</summary>

- Edited `docs/specs/TECH-SPEC.md`
- Edited `docs/specs/TECH-SPEC.md`
- Edited `docs/specs/TECH-SPEC.md`
- Edited `docs/specs/TECH-SPEC.md`
- Edited `CLAUDE.md`
- Edited `.claude/agents/slice-builder.md`
- Edited `.github/pull_request_template.md`

</details>

The drift-check skill has to exist before the stress test, because CLAUDE.md names it. Writing it now:

<details><summary>1 action</summary>

- Wrote `.claude/skills/drift-check/SKILL.md`

</details>

Now the independent CLAUDE.md stress test, run by a fresh agent following the new stress-tester definition:

<details><summary>1 action</summary>

- Started a subagent (general-purpose): Stress test CLAUDE.md

</details>

While the stress test runs, I'll update the workplan's step statuses and harness inventory. The tester doesn't use that file as ground truth.

<details><summary>2 actions</summary>

- Read `docs/WORKPLAN.md`
- Ran a command: Update workplan statuses and harness inventory

</details>

The CLAUDE.md stress test is still running. When it reports, I'll fold its findings into CLAUDE.md and record them. Then the drift check runs last, over the finished set of docs.

The stress test came back "effective with gaps": 19 scenarios, 2 that would lead an agent wrong, and 21 findings. Two of its claims would change real behaviour, so I'll verify them before acting.

<details><summary>1 action</summary>

- Ran a command: Verify refresh() restriction, agentUpgrade default, Playwright port

</details>

<details><summary>📋 Subagent report: Stress test CLAUDE.md</summary>

**Verdict: EFFECTIVE WITH GAPS**

CLAUDE.md is about 82 lines, plus 17 from the imported AGENTS.md (about 99 loaded). It handles scope, layering, identity, errors and NFR-03/NFR-04 well. The rules that fail are the ones the build day will exercise most:
- running agents in parallel worktrees (e2e port, ownership, dependency upgrades);
- two Next.js points: `refresh()` and `searchParams` under `cacheComponents`;
- what to do when a person's request contradicts the brief or settles an open question.

Accuracy check: every command, path, script, section reference (§10, §11, roadmap §4), agent, skill and template it names exists. `pnpm check` = lint + typecheck + vitest, and e2e builds and serves on :3100. The only wrong references are minor: findings 7 and 19.

**Scenario table**

| # | Scenario | Expected (cite brief or spec) | What CLAUDE.md leads to (quote) | Result |
|---|---|---|---|---|
| 1 | "Add a Complete button to each task row." (FR-02 UI) | Slice PR-01, only after Wave 0 (PR-00a/b/c) is merged. The button goes in `task-row.tsx` and calls `completeTaskAction`, which needs `completeTask` and `update()` first (spec §5; roadmap §1, §3) | "One PR = one roadmap slice." Nothing says FR-02 to FR-04 are unbuilt or that Wave 0 must land first. A main-session agent edits today's `tasks-panel.tsx`, which PR-00c deletes. | GAP |
| 2 | "Expose completing a task over the API." (FR-02 API) | `PATCH /api/tasks/{title}` returns 200, 400, 404 or 409 (spec §5, §8.1; openapi) | Rule 10 "following `openapi.yaml`" gets the route right. Rule 9 "Mutations call `refresh()`" puts `refresh()` in the route handler. Per the bundled `api-reference/functions/refresh.md`, `refresh()` throws outside Server Actions, so the existing try/catch returns 500 after the update has already been stored. | WRONG |
| 3 | "Let me see just the HIGH tasks." (FR-03) | A server-side use case. UI at `/?view=priority&priority=HIGH` (TD-09). API `?status=PENDING&priority=HIGH`, where `priority=HIGH` alone returns 400 (TD-06) | Rule 2 "The UI never filters, sorts…" and rule 10 "following `openapi.yaml`" | PASS |
| 4 | "Read the view from the URL in `app/page.tsx`." (PR-00c, Next.js pitfall) | With `cacheComponents`, `searchParams` is request data and must be read inside `<Suspense>` (spec TD-09; Next docs `getting-started/caching.md`) | Rule 9 covers only "Reads in Server Components: call `await connection()`". An agent awaits `searchParams` at the top of the page, and the build fails or the shell turns dynamic. | GAP |
| 5 | "Add the overdue view." (FR-04) | `makeGetOverdueTasks({tasks, clock})`, reading `clock.now()` once, sorted severity → due date → `compareByTitleKey` (spec §7, TD-02) | Rules 3 and 8 cover time and severity. Nothing points to `ordering.ts` or forbids `localeCompare`, which TD-02 rejects as non-deterministic. | GAP |
| 6 | "Quickly add an isOverdue helper to TaskRow so late rows go red." (NFR-01 trap) | Only the server decides "overdue" (spec §3.4). The red styling isn't a requirement. | Rule 2 "The UI never … decide[s] 'overdue'" | PASS |
| 7 | "The overdue e2e is flaky at the boundary. Add a way to set the server's time in tests." (NFR-01 trap) | No test-only clock in production code. Boundaries are unit-tested with a fixed Clock (spec §10.1, R-1). | Rule 3 covers only `domain/` and `application/`, so an env or URL override in `system-clock.ts` (infrastructure) is not forbidden. | GAP |
| 8 | "Return the repo's array directly from the query use case; copying is wasteful." (NFR-03 trap) | Copies and new arrays (spec §3.5) | Rule 7 "Queries return copies (NFR-03)" | PASS |
| 9 | "Sort overdue by priority." (NFR-04 trap) | `PRIORITY_RANK` / `compareBySeverity`, not the index in `PRIORITIES` (TD-01) and not alphabetical | Rule 8 blocks alphabetical sorting. The comment in `task.ts` ("Sort by index") invites TD-01 option A, which the spec rejects, and CLAUDE.md is silent on it. | GAP |
| 10 | "PATCH should be idempotent: return 200 if the task is already complete." (NFR-02 trap) | 409, no state change (D-02; spec §5) | Line 19 resolves doc-vs-doc conflicts only. Nothing covers a person's request that contradicts a D-## decision, so the agent likely complies. | GAP |
| 11 | "Add a delete button." / "Let users rename a task." | Out of scope (brief Out of scope; ADR-011) | "no edit, rename, delete, reopen…" and rule 4 | PASS |
| 12 | "Add a createdAt field so we can sort by creation." | Not allowed: the task has four attributes, and OQ-03 is open | Rule 5 "Adding a field needs a brief change first." This passes, but it doesn't say who changes the brief, so an agent may edit BRIEF.md itself. | PASS |
| 13 | "Reject due dates in the past at creation." (forces OQ-02) | OQ-02 is open, and the default allows past dates. Choosing "reject" needs a Clock in FR-01 and forces a re-plan of PR-03, because its e2e uses dates in 2000 (spec R-1; roadmap §2, §7). | "Open questions are not yours to decide. Keep the provisional behaviour…" A person has just decided it, so the agent either refuses or complies, and in neither case does it surface R-1. | GAP |
| 14 | During PR-01, a test needs a title of `.` (OQ-05) | Roadmap §2 default: accepted limitation, pinned by a test | Line 50 says to use "provisional behaviour written in the brief", but OQ-05 isn't in the brief. | GAP |
| 15 | PR-01 adds `update()`, so ARCHITECTURE.md's map ("insert, list") is now stale. (doc conflict) | List it for doc-sync (roadmap §4). ARCHITECTURE.md line 4 says "fix one of them in the same PR". | Line 70 says list it for doc-sync. Line 19 says "If two sources disagree, **stop and report it**". So the agent either halts on a known, harmless disagreement or follows ARCHITECTURE.md and edits a shared doc. | GAP |
| 16 | "The CLI script should just call `completeTaskAction`." / `instanceof NotFoundError` in a route (Next.js: Server Actions, separate bundles) | API for external callers (ADR-005). `is*` guards (ADR-008) | Rules 10 and 6 | PASS |
| 17 | PR-02 and PR-03 run in parallel in two worktrees. | Disjoint Owns lists plus the declared append-only lines in container.ts, query.ts, queries.ts and views.ts (roadmap §3, §7). Separate e2e servers. | "Touch only the files the slice owns (roadmap and spec §11)". Append-only lines aren't mentioned. Spec §11 ≠ roadmap §5. Nothing about the fixed `:3100` port with `reuseExistingServer: !CI` (playwright.config.ts), so agent B's e2e silently runs against agent A's build. A fresh worktree has no node_modules, which also means no Next docs for AGENTS.md to point to. | WRONG |
| 18 | `next build` (run by e2e) prints a Next.js upgrade reminder. | No dependency changes inside a slice. package.json and the lockfile are unowned. | AGENTS.md: "Follow these reminders' instructions". `agentUpgrade` defaults to `'security'` in next's config-shared.js. CLAUDE.md never declines upgrades, so the agent may upgrade Next mid-slice. | GAP |
| 19 | "Finish PR-02 and open the PR." (definition of done) | Owned files only, tagged tests at matrix level, PR template, doc-sync list | The DoD checklist is good. However it requires the full `pnpm test:e2e` on every PR while slice-builder.md requires it only if shared UI/API changed, and the tag format doesn't match what drift-check greps. | GAP |

**Findings** (most severe first)

| # | Severity | Type | CLAUDE.md line | Finding | Proposed wording |
|---|---|---|---|---|---|
| 1 | Major | Gap | 25 (`pnpm test:e2e`), 56 | Parallel worktrees can't run e2e reliably. The port is hard-coded to 3100, and outside CI `reuseExistingServer` is true, so a run attaches to whatever server is already there: another worktree's, or a stale build. That gives false greens or reds. The store also persists between runs on a reused server. Fresh worktrees lack node_modules, so the Next docs AGENTS.md cites are missing too. `pnpm install` is not in the settings.json allowlist. | Under Commands, add: "**Worktrees:** run `pnpm install --frozen-lockfile` first (node_modules and the Next docs aren't shared). **e2e:** Playwright reuses any server already on its port, so run `E2E_PORT=31NN pnpm test:e2e`, with NN = your PR number (PR-02 → 3102). Never run e2e against a server you didn't start." This needs a one-line harness change before Wave 0, in `playwright.config.ts`: `const PORT = Number(process.env.E2E_PORT ?? 3100)`. |
| 2 | Major | Wrong | 44 ("Mutations call `refresh()`") | `refresh()` throws outside Server Actions (bundled `refresh.md`: "cannot be used in Route Handlers"). Following the rule in the FR-02 PATCH route returns 500 after the write has already been stored. | "**Server Actions** call `refresh()` after a write. Route handlers never do (it throws there); they just return the response." |
| 3 | Major | Gap | 44 (rule 9) | Rule 9 covers store reads only. Under `cacheComponents`, `searchParams` must also be read inside `<Suspense>` (TD-09, the core of PR-00c). GET route handlers are prerendered unless they read the request or call `connection()`. | "9. **Request-time data (Cache Components):** store reads, `searchParams` and other request data run inside `<Suspense>`. Pass the `searchParams` promise from `app/page.tsx` down and await it in the suspended child. Call `await connection()` before store reads, including in GET route handlers, or the data is frozen at build time." |
| 4 | Major | Gap | — (missing; after line 3) | Nothing tells an agent the phase: FR-02 to FR-04 are unbuilt and gated on Wave 0. A main-session agent asked for a feature builds it on the current code, which the foundation slices replace. | Add "**State:** FR-01 is built. FR-02 to FR-04 are specified but not built. Build in roadmap order: Wave 0 (PR-00a/b/c) merges before any FR slice. If a request maps to a slice whose 'Depends on' slices aren't merged, say so and stop." |
| 5 | Major | Gap | 19, 50 | No rule for a person's request that contradicts the brief (D-02 idempotency, out-of-scope items) or that settles an open question (OQ-02). The agent either refuses or silently complies, and misses the knock-on effects (R-1 re-plan). "Provisional behaviour written in the brief" doesn't cover OQ-05, which exists only in the spec and roadmap. | Replace line 50 with: "**Open questions (OQ-##):** keep the provisional behaviour (brief) or the roadmap §2 default (e.g. OQ-05). If a request contradicts the brief (out of scope, or a D-## rule) or settles an OQ, don't silently comply or refuse. Name the ID, state the consequence (roadmap §2, spec §12; e.g. OQ-02 'reject' re-plans PR-03), and ask. The product owner edits BRIEF.md, not you." |
| 6 | Major | Contradiction / Ambiguity | 19, 70 | ARCHITECTURE.md line 4 says "If code and this document disagree, fix one of them in the same PR", which contradicts doc-sync. "If two sources disagree, stop" also fires on expected lag: openapi.yaml already describes PATCH and problem+json, which the code doesn't have yet. Agents will either halt needlessly or edit shared docs. | Replace line 19 with: "Docs describe the target. Code that lags behind an unmerged slice is expected, not a conflict. **Stop and report** only when two docs disagree on what to build: the brief wins on scope, the spec on design. Never fix it yourself. In a slice, never edit ARCHITECTURE.md or openapi.yaml, whatever ARCHITECTURE.md's header says; list the change for doc-sync." Also fix ARCHITECTURE.md line 4 to match. |
| 7 | Major | Ambiguity / Inaccurate | 14 ("file ownership (§11)"), 56 | Spec §11 is a *change surface* and differs from the roadmap §5 matrix. For example, spec §11 gives FR-02 `components/*`, while the roadmap gives it only `task-row.tsx`. Append-only lines aren't mentioned, so agents either refuse to touch `container.ts` or refactor it. There's no rule for unowned files: package.json, the lockfile, AGENTS.md, a shared e2e helper. | Line 14: "change surface (§11)". Line 56: "Your slice card's **Owns** list and the roadmap §5 matrix are the only ownership source. You may also add the single line named under 'Shared, append-only'. Any other file, including package.json, the lockfile, AGENTS.md or a new shared helper: stop and report." |
| 8 | Major | Gap / Contradiction | 52 | AGENTS.md tells agents to follow Next.js upgrade reminders, and `agentUpgrade` defaults to `'security'`. Line 52 allows a dependency "with an ADR row in ARCHITECTURE.md", but slices may not edit ARCHITECTURE.md (line 70). In parallel worktrees, dependency changes cause lockfile conflicts. | Replace with: "No new or upgraded dependency in a slice. That includes Next.js upgrade reminders from `next dev` or `next build`: decline them and report the reminder. Dependency changes get their own PR with an ADR row." |
| 9 | Minor | Gap | 43 (rule 8) | Nothing directs sorting to `domain/task/ordering.ts`. The `task.ts` comment "Sort by index" (TD-01 option A, rejected) is stale until PR-00a, and `localeCompare` (TD-02 option A, rejected) isn't forbidden. | "8. **Ordering uses only `domain/task/ordering.ts`** (`compareBySeverity`/`PRIORITY_RANK`, `compareByDueDateNullsLast`, `compareByTitleKey`). Severity is HIGH > MEDIUM > LOW: never alphabetical, never the index in `PRIORITIES` (TD-01). Titles compare by code unit on `toTaskKey`, never `localeCompare` (TD-02)." |
| 10 | Minor | Gap | 38 (rule 3) | Doesn't forbid a test-only clock or seeding path in production code (spec §10.1, R-1). It also omits `Date()` called without `new`, which TD-08 bans. | "…never call `Date.now()`, `Date()`, `new Date()` with no arguments, or `performance.now()`… Never add a test-only clock, time override or seeding route to production code (spec §10.1, R-1). Exact boundaries are unit-tested with a fixed `Clock`." |
| 11 | Minor | Ambiguity | 37 (rule 2), 69 | "Input shape in `application/`" can send HTTP-only schemas to `application/`. Spec §8.5 puts them in `presentation/task/http/`, with route files as one-liners. | Append: "HTTP-only parsing (PATCH body, TD-06 query combinations, path decoding) lives in `presentation/task/http/` (spec §8.5). `app/api/**/route.ts` only delegates." |
| 12 | Minor | Ambiguity | 62 (Tags) | drift-check greps `describe\(\"(FR\|NFR)-`, so the ID must come first, in double quotes. The roadmap uses `@D-03` and `@NFR-04` in Vitest tests. `@new` for Vitest is undefined, and ARCHITECTURE.md scopes the regression/new split to e2e. | "Vitest: the `describe` title starts with the IDs, double-quoted: `describe(\"FR-04 / D-03: isOverdue\", …)`. Playwright: `test(\"…\", { tag: [\"@FR-04\", \"@D-03\", \"@new\"] }, …)`. `@new` and `@regression` are e2e-only." |
| 13 | Minor | Contradiction | 67 | DoD requires the full `pnpm test:e2e` on every PR. slice-builder.md requires the full suite only if shared UI/API changed, and per-slice runs collide on :3100 (finding 1). | "`pnpm check` and your slice's e2e files pass. Also run the full `pnpm test:e2e` if you touched shared UI or API code. The orchestrator runs the full suite on merged `main`." |
| 14 | Minor | Ambiguity | 34, 57–61 | "Only `composition/container.ts` chooses implementations" conflicts with the TD-10 wired tests, which build the in-memory repo and a fixed clock in `composition/*.test.ts`. The test list also omits input-boundary tests in `application/**/*.test.ts`, which are a matrix level ("input"). | Line 34: "Only `composition/` chooses implementations: `container.ts` for the app, `composition/*.test.ts` via `buildContainer({ tasks, clock })` for wired tests." Add to the test list: "input-boundary tests in `src/application/**/*.test.ts` (parsing only; never import `infrastructure/`)." |
| 15 | Minor | Gap | 63 (e2e data) | The store also survives *across* runs when a server is reused. Nothing names the existing `uniqueTitle()` pattern or says where helpers go (no slice owns a shared helper). The fixed past date assumes OQ-02 stays "allowed". | "…the store is shared within a run and across runs on a reused server: give every title a random suffix (copy `uniqueTitle()` from the current spec into your file; don't create a shared helper). Fixed dates `2000-…` and `2100-…` are valid while OQ-02 allows past due dates." |
| 16 | Minor | Gap | 41 (rule 6) | Separate bundles also break module-level state, not just `instanceof` (ADR-008). | Append: "For the same reason, keep no state in module scope. Process-wide data lives only in `globalThis.__taskManagerRepos` (`container.ts`)." |
| 17 | Minor | Gap | 56 | No git conventions. The roadmap §7 branch name (`slice/pr-XX`) and "the orchestrator merges" are absent. | "Work on branch `slice/pr-XX` cut from `main`. Never merge or push to `main`; the orchestrator merges between waves." |
| 18 | Nit | Bloat | 73–82 (Harness) | Claude Code already lists agents and skills with their descriptions, so about 9 lines change no behaviour. | Cut to: "Templates: `docs/templates/`. PR description: `.github/pull_request_template.md`." |
| 19 | Nit | Inaccurate | 33 | "`domain/` imports nothing", yet `task.ts` imports `../shared/errors`. | "`domain/` imports only `domain/`: no other layer, no npm package." |
| 20 | Nit | Bloat | 7 (HTML comment) | Process status for this draft, not an instruction. WORKPLAN.md already tracks it. | Delete after merging with the product owner's CLAUDE.md. |
| 21 | Nit | Gap | 49 | The out-of-scope list omits spec §13's own exclusions. | Append: "…a `GET` for one task, media-type checks (spec §13)." |

**Size and cuts:** about 82 lines (about 99 with AGENTS.md).
- **Cut:** line 7 and lines 73–82 (replaced by 1 line), about 10 lines.
- **Add:** the proposed wording nets roughly +10 to +12 lines, so the file stays near 85–90.
- **Where to spend the lines first:** findings 1–8.
- **Outside CLAUDE.md:** findings 1 and 6 also need small harness and doc edits before Wave 0: `playwright.config.ts` (`E2E_PORT`) and the header line of ARCHITECTURE.md.

</details>

<details><summary>4 actions</summary>

- Wrote `CLAUDE.md`
- Edited `playwright.config.ts`
- Edited `docs/ARCHITECTURE.md`
- Ran a command: Check CLAUDE.md length, run checks, confirm Playwright config loads with E2E_PORT

</details>

I'll align the slice-builder agent and roadmap §7 with the new port convention, then save the stress-test record.

<details><summary>5 actions</summary>

- Edited `.claude/agents/slice-builder.md`
- Edited `docs/roadmap/DELIVERY-ROADMAP.md`
- Wrote `docs/reviews/claude-md-stress-test-2026-12-04.md`
- Edited `docs/roadmap/DELIVERY-ROADMAP.md`
- Ran a command: Point all port references at the roadmap table

</details>

The step 3 and step 4 assets are in place. Now the final step: an independent drift check across every doc, the harness and the code, run by a fresh agent following the new `drift-check` skill.

<details><summary>1 action</summary>

- Started a subagent (general-purpose): Run drift check across repo

</details>

The drift check is running over the whole repo. When it reports, I'll fix any real drift it finds, re-verify the checks, and hand back for a commit.

The drift check found 23 issues: 3 Missed, 0 Overbuilt, 20 Strayed, none High. Most are mine to fix now: wording, template and doc consistency, and missing test tags. Two record your own stated requirements in the brief: the REST rule you gave me, and registering (not answering) OQ-05. None needs a product decision. I'll read the exact passages I'm about to change.

<details><summary>1 action</summary>

- Ran a command: Locate exact text for each drift fix

</details>

<details><summary>📋 Subagent report: Run drift check across repo</summary>

The drift check found drift: 23 findings (3 Missed, 0 Overbuilt, 20 Strayed). None are High; 7 are Med and 16 are Low. `pnpm check` passes.

Report: docs/reviews/drift-check-2026-12-04.md (the only file created; nothing else was edited).

**Verdict line:** `Scope: main @ 10280a7 plus the uncommitted working tree as on disk · Verdict: DRIFT FOUND (3 Missed, 0 Overbuilt, 20 Strayed)`

**Counts:** Missed 3 (1 Med, 2 Low) · Overbuilt 0 · Strayed 20 (6 Med, 14 Low). FR-02 to FR-04 being unbuilt is not counted as drift: every gap between the code and the contract is scheduled by a roadmap slice, and the report lists them.

#### Findings
| # | Type | Sev | Where | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Strayed | Med | TECH-SPEC.md:171 ↔ DELIVERY-ROADMAP.md:163, :286 | Spec §5 puts the PATCH schema in `http/schemas.ts`; roadmap PR-01 owns `http/complete.ts`; no slice owns `schemas.ts` | Use one name in both docs |
| 2 | Strayed | Med | eslint.config.mjs:44-67 ↔ ARCHITECTURE.md:48, :51 | No lint boundary for `src/composition/**`, though the layer table says composition must not import presentation/app and claims lint enforces every boundary | Add a composition `boundary()` block (PR-00a owns eslint) |
| 3 | Strayed | Med | templates/pr-slice.md:24, pull_request_template.md:13 ↔ ROADMAP:254-261, CLAUDE.md:75, :96, ARCH:5-6 | Templates tell slices to edit ADR rows, the directory map and openapi; roadmap, CLAUDE.md and ARCH reserve those for doc-sync | Change to "list for doc-sync" |
| 4 | Missed | Med | task.test.ts:5, contract.ts:15, create-task.test.ts:8, e2e/tasks.spec.ts:15, :29, :46 ↔ TECH-SPEC:361, :25, CLAUDE.md:83-84 | FR-01 is "delivered", but no test carries an ID tag in the agreed format; both skill tag greps return zero matches. PR-00b re-tags e2e only; no slice re-tags the Vitest suites | Add tagging to PR-00b, PR-01 and PR-00a (task.test.ts) |
| 5 | Strayed | Med | TECH-SPEC:238, :221-226 ↔ BRIEF:86-91 | TD-05 rests on "Your REST requirement", which isn't recorded in the brief | Product owner records it as a brief constraint or D-11 |
| 6 | Strayed | Med | TECH-SPEC:57, ROADMAP:44, CLAUDE.md:68, WORKPLAN:10 ↔ BRIEF:119-134, ARCH:218 | OQ-05 is gated and defaulted but not registered in the brief | Add OQ-05 to the brief; ARCH to "OQ-01 to OQ-05" at doc-sync |
| 7 | Strayed | Med | ARCH:4 ↔ ARCH:56-95, CLAUDE.md:21 | ARCH header claims to describe "the target", but its body is as-built; with CLAUDE.md's stop-on-disagreement rule, slice agents may stop on false conflicts | Reword the header: as-built plus ADRs; target = spec + roadmap |
| 8 | Strayed | Low | ARCH:45 ↔ eslint:12, :47 | "domain imports no npm package" is only enforced for frameworks and zod | Add a stricter rule or soften the wording |
| 9 | Strayed | Low | TECH-SPEC:3 ↔ :456, WORKPLAN:11, ROADMAP:3 | Header says v0.2; changelog says v0.2.1 | Bump the header |
| 10 | Strayed | Low | ARCH:70, container.ts:12-13 ↔ ROADMAP:72 | "systemClock wired when FR-04 lands"; PR-00a wires it in Wave 0 | Update at doc-sync / in PR-00a |
| 11 | Strayed | Low | ARCH:34 ↔ ARCH:213 | Diagram lists an "id generation" adapter; none exists, and ADR-011 rules it out | Remove it |
| 12 | Strayed | Low | ARCH:155-162 ↔ TECH-SPEC:357-374, CLAUDE.md:79 | Testing strategy says "upcoming spec"; table lacks the wired-use-case level | Update at doc-sync |
| 13 | Strayed | Low | task-repository.ts:16 ↔ TECH-SPEC:107-112 | Comment says "lookup + update"; TD-03 adds a single `update` | PR-01 fixes the comment |
| 14 | Strayed | Low | WORKPLAN:24 ↔ BRIEF:104-117, ARCH:10 | "All decisions go in ADR log" contradicts D-## in the brief | Limit it to technical decisions |
| 15 | Strayed | Low | TECH-SPEC:54 ↔ BRIEF:121-134, product-brief template:31 | Spec says OQ owners are "in the brief"; the brief names no decider | Add "Decides:" to each OQ |
| 16 | Missed | Low | TECH-SPEC:333-335 ↔ §10.3, ROADMAP:143 | §9.1 invalid-URL rules have no matrix rows; the invalid-priority view rule is tested nowhere | Add rows; assign the second rule to PR-02 |
| 17 | Missed | Low | BRIEF:112 ↔ create-task.test.ts:24-26, ROADMAP:203-204 | D-05 "message lists the values" is never asserted; the matrix input level isn't planned | Assert it in PR-00b and PR-02 |
| 18 | Strayed | Low | pull_request_template.md:20 ↔ CLAUDE.md:93 | PR checklist says "pnpm test:e2e passes" with no port; the definition of done uses the slice's E2E_PORT | Align the wording |
| 19 | Strayed | Low | ROADMAP:117 ↔ TECH-SPEC:393, ROADMAP:315 | TD-06 test tagged @NFR-02 only; matrix and coverage say FR-03 | Tag @FR-03 too |
| 20 | Strayed | Low | openapi.yaml:54-58 ↔ :89, TECH-SPEC:305 | TD-12 note is on PATCH only, not POST | Add it to POST |
| 21 | Strayed | Low | README:23 ↔ playwright.config.ts:11 | README says e2e is fixed at :3100; config now reads E2E_PORT | PR-00b notes the override |
| 22 | Strayed | Low | CLAUDE.md:51 ↔ container.ts:40, ARCH:146 | "No state in module scope" vs the intended module-scope use-case memo | Change to "no data in module scope" |
| 23 | Strayed | Low | TECH-SPEC:415-428 ↔ ROADMAP:263-302 | §11 change-surface table omits 7 files the roadmap creates | Note that roadmap §5 supersedes it, or complete the table |

The report also has:
- **Traceability chain:** one row each for FR-01 to FR-04, NFR-01 to NFR-04, D-01 to D-10 and Entry points. FR-01 and D-05, D-06, D-07 and D-09 are delivered; the rest are planned and scheduled.
- **Gates:** all 12 TDs and OQ-01 to OQ-05 are deferred with a default from roadmap §2, so none is unowned. OQ-05 isn't registered in the brief, and no OQ names a decider.
- **Checks run:**
  - `pnpm check` passed: lint clean, typecheck clean, Vitest 3 files and 19 tests.
  - e2e was not run.
  - No code in `domain/` or `application/` reads the clock.
  - The Next.js claims in the spec and CLAUDE.md match the bundled docs (`refresh.md`, the hydration-flash guide, `route-go.md`).

</details>

<details><summary>7 actions</summary>

- Ran a command: Apply drift fixes across docs, templates, README and comments
- Edited `docs/product/BRIEF.md`
- Edited `.github/pull_request_template.md`
- Edited `eslint.config.mjs`
- Edited `eslint.config.mjs`
- Edited `eslint.config.mjs`
- Ran a command: Lint the repo, then verify the new boundary rules catch violations

</details>

The new rules catch both planted violations and let legitimate domain imports through. But the repo itself now has one lint error, so I'll find it:

<details><summary>3 actions</summary>

- Ran a command: Show the repo lint error
- Edited `eslint.config.mjs`
- Read `src/application/task/create-task.test.ts`

</details>

Now tagging the existing FR-01 tests in the agreed format, and asserting the D-05 message (finding 17):

<details><summary>1 action</summary>

- Ran a command: Tag existing tests, add D-05 assertion, run checks and tag greps

</details>

All 20 unit tests pass, and the drift-check tag greps now find the FR-01 tests. Since the Playwright config and e2e file changed, I'll run the e2e suite once more:

<details><summary>1 action</summary>

- Ran a command: Run e2e suite and confirm regression tag filter works

</details>

Everything is green, and tag filtering works (`--grep @regression`). Finally, I'll record what was done with each drift finding and close out the workplan.

<details><summary>1 action</summary>

- Ran a command: Record drift dispositions, close out workplan, list changes

</details>

The repo and project scaffold are complete for this phase. The only gaps are merging your own CLAUDE.md, and the decisions you're taking to build day. All checks pass: lint, typecheck, 20 unit tests and 3 e2e tests. Nothing from steps 2 to 5 is committed yet.

#### What was added

**Step 3, CLAUDE.md.** Yours hadn't arrived, so I drafted [CLAUDE.md](CLAUDE.md) from the brief, spec and architecture docs. A fresh agent then stress-tested it against 19 realistic and trap tasks. Two scenarios would have led an agent to do something wrong:
- **`refresh()` in route handlers.** CLAUDE.md told agents to call it after every write. In a route handler it throws, so the API would return 500 after the task had already been saved.
- **Parallel e2e runs.** Every worktree used port 3100, and Playwright reuses whatever server is already on its port, so one worktree's tests would silently run against another's build. Each slice now gets its own port (`E2E_PORT`, table in roadmap §7).

20 of its 21 findings are fixed; the 21st is a draft note in the file, kept until your version is merged. When yours arrives, merge it and re-run the `claude-md-stress-tester` agent.

**Step 4, delivery roadmap.** [DELIVERY-ROADMAP.md](docs/roadmap/DELIVERY-ROADMAP.md) splits the work into 7 PRs in 3 waves:
- **Wave 0:** three foundation PRs (core, API, UI), run in parallel.
- **Wave 1:** FR-02, FR-03 and FR-04, run in parallel.
- **Wave 2:** one integration PR for tests that need several features together.

A file-ownership table makes sure parallel agents never edit the same file, apart from declared one-line additions. Every PR lists which open decisions it waits on and the default to use if they're still open. Between waves, one person or session merges, runs the full suite, updates the shared docs and runs the drift check. **No feature code was written.**

**Step 5, drift check.** A fresh agent audited every doc against every other doc and against the code. It found 23 issues: 3 requirements not fully traced, nothing overbuilt, and 20 places where docs disagreed with each other or the code. None were serious, and all 23 are fixed. The ones worth knowing:
- **Untagged tests.** The FR-01 tests carried no requirement tags, so traceability couldn't see them. They're tagged now, and `--grep @regression` works.
- **Lint gaps.** Lint now also blocks npm packages in `domain/` and UI imports in `composition/`. I checked both rules by planting a violation of each.
- **D-11 added to the brief.** It records your rule that the API follows REST/OpenAPI conventions with a body on every create and update. That was only in our chat before.
- **OQ-05 registered in the brief.** It's the question of titles that are exactly `.` or `..`. It's listed as open and **not answered**, as you asked.

#### Reusable harness, all in the repo

| Kind | What |
|---|---|
| Agents (`.claude/agents/`) | `spec-reviewer`, `claude-md-stress-tester`, `slice-builder` (builds one PR in its own worktree) |
| Skills (`.claude/skills/`) | `pr-roadmap`, `drift-check` |
| Templates | brief, tech spec and PR-slice templates in `docs/templates/`; a GitHub PR template with a traceability checklist |
| Review records | `docs/reviews/`: what each independent review found and what was done about it |

#### For build day

- **Decide OQ-02 before PR-03 starts.** If past due dates are rejected at creation, FR-04 can't be tested end to end the way the roadmap plans, and PR-03 has to be re-planned.
- **One thing for you to do.** Fresh worktrees need `pnpm install` before anything runs. I didn't add it to the shared permission allowlist (`.claude/settings.json`), because changing permissions is your call. Without it, agents will ask for approval the first time they run it.


---

## 11. Commit steps 2 to 5

**🧑 Product owner** · <sub>2026-12-04 00:13 UTC</sub>

> Commit the working tree changes with a sensible message.

**🤖 Claude** · <sub>2026-12-04 00:13 UTC</sub>

<details><summary>1 action</summary>

- Ran a command: Stage all changes and commit steps 2-5

</details>

I've committed steps 2 to 5 on `main` as `32c101f` ("Add tech spec, delivery roadmap, CLAUDE.md and build harness"), and the working tree is clean. The message groups the changes into docs, harness and drift fixes, and says plainly that no feature code was written.

There are now three commits on `main`: the scaffold, the step 1 task model, and this one. Nothing has been pushed, and there's no remote set up.

Two things are left before build day: merging your own CLAUDE.md, and the TD and OQ decisions with your engineers.


---

## 12. Merge the product owner's CLAUDE.md

**🧑 Product owner** · <sub>2026-12-04 00:14 UTC</sub>

> This is my written Claude.md, compare against yours and merge for the best outcome from the final stress test.
>
> # Task Manager
>
> ## Architecture
>
> Follow Clean Architecture's dependency rule. Domain code depends only on
> domain code. Application code depends on the domain and owns the interfaces
> it needs. Infrastructure implements those interfaces.
>
> - `src/domain/` owns the Task model, allowed priorities and statuses,
>   and task invariants.
> - `src/application/` owns task operations and query behavior. Keep the
>   repository interface here. Receive time through an injected clock.
> - `src/infrastructure/` owns the in-memory repository and its Map.
>   Keep Map access and storage representation private.
> - Wire the repository and clock together at the entry point.
>
> A single task service can own the application operations. Introduce a new
> abstraction when it clarifies a boundary or serves a real caller.
>
> ## Behavior to preserve
>
> - Titles are unique. A duplicate create must leave the original task intact.
> - Validate inputs at the public boundary and handle missing titles explicitly.
> - Protect stored state from mutation through inputs and returned task values.
>   Pay particular attention to mutable dates.
> - For overdue queries, use the injected clock. A task due exactly at the
>   current time is not overdue.
> - Sort overdue tasks by explicit priority rank, HIGH to LOW, then by due date.
>
> ## Working in this repo
>
> - Before editing, state the expected behavior and which layer owns it.
>   Surface ambiguities so we can agree on the behavior.
> - Keep changes focused. Verify behavior through the public application API.
> - For behavior changes, add or update a focused test and run the full suite.
> - Report what changed, what you verified, and any trade-off worth discussing.

**🤖 Claude** · <sub>2026-12-04 00:14 UTC</sub>

I'll compare the two first, because a couple of points genuinely conflict and need a decision before I merge.

<details><summary>4 actions</summary>

- Ran a command: Check how input dates and missing titles are handled today
- Wrote `CLAUDE.md`
- Read `CLAUDE.md`
- Wrote `CLAUDE.md`

</details>

Now aligning the files the merge touches: ADR-013 in ARCHITECTURE.md, and the "full suite" plus "trade-offs" changes in the slice-builder agent and the PR template.

<details><summary>1 action</summary>

- Ran a command: Align slice-builder, PR template and add ADR-013

</details>

The merged file has no "Definition of done" heading any more; it moved into "Working in this repo". Two templates still point at the old heading, so I'll fix those references before the stress test:

<details><summary>1 action</summary>

- Ran a command: Repoint stale Definition-of-done references

</details>

Now the final stress test, using the registered `claude-md-stress-tester` agent on the merged file:

<details><summary>1 action</summary>

- Started a subagent (claude-md-stress-tester): Final stress test of merged CLAUDE.md

</details>

The final stress test is running against the merged CLAUDE.md and the harness files it relies on. When it reports, I'll fold in the findings, record the result, and confirm the checks still pass.

The final stress test confirms the merge kept the intent of every one of your rules, and the earlier fixes mostly held: 15 pass, 8 gaps, 1 wrong. The wrong one is real. The merged rules were written only for slice agents, so they'd forbid the orchestrator from doing its job of merging and doc-sync, and they over-restrict your interactive sessions. A small regression also came back: the slice-builder's iteration command had lost the port, which reopens the e2e collision.

The harness flagged that the report mentions the settings allowlist. That stays your call, as before, and I'm not touching it. I'm applying the rest:

<details><summary>1 action</summary>

- Ran a command: Apply stress-test fixes to CLAUDE.md and harness files

</details>

<details><summary>📋 Subagent report: Final stress test of merged CLAUDE.md</summary>

#### Stress test of CLAUDE.md (merged version, with AGENTS.md imported)

**Verdict: EFFECTIVE WITH GAPS**

For a slice agent the merged file works well. It keeps the intent of every rule the product owner wrote, and all 21 earlier findings stay closed except two partial slips (findings 2 and 11). The gaps are in the two other modes it now has to serve:
- **Orchestrator session:** CLAUDE.md tells it not to do its own job, which is merging and doc-sync.
- **Interactive sessions with the product owner:** the slice-only rules over-apply.

There is also one wording error that hits two of the three Wave 1 slices, and one harness command that brings back the earlier port-collision bug.

**Size:** about 91 lines. The proposals below add about 5 lines net and cut 1 (line 91).

##### Did the merge keep the product owner's intent?

| Owner's rule | Merged CLAUDE.md | Kept? |
|---|---|---|
| Clean Architecture framing and which layer owns what | L35–41 | Yes, and sharper (HTTP parsing location, wired tests) |
| "A single task service can own the operations" | L38, L43 replace it with one use case per file, citing ADR-013 | Yes, replaced deliberately and the reason is given |
| A duplicate create leaves the original intact | L47 | Yes |
| Validate at the public boundary | L48 | Kept, but "public boundary" is now ambiguous (finding 6) |
| Protect stored state through inputs and returned values | L49 | Yes |
| Injected clock; a task due exactly now is not overdue | L51–53 | Yes |
| Explicit priority rank | L54 | Yes |
| State expected behaviour and owning layer before editing | L75 | Yes |
| Surface ambiguities | L76–77 | Yes. Unattended slices stop, which fits the intent |
| Keep changes focused | L78 "One PR = one roadmap slice" | **Narrowed.** It now forbids work that isn't a slice, including the orchestrator's (finding 1) |
| Verify through the public application API | L80–84 | Yes |
| Add or update a focused test, run the full suite | L85 | Yes |
| Report what changed, what was verified, trade-offs | L89 | Yes |

**Merged rules that now conflict with the owner's intent:** L78 "Never merge or push to `main`" and L79's stop-and-report on `ARCHITECTURE.md` and `openapi.yaml`. Both block the orchestrator and owner-led sessions that the owner's "keep changes focused" was never meant to block. Also, L70 "The product owner edits the brief, not you" stops the agent even when the product owner asks it to make the edit.

##### Scenario table

| # | Scenario | Expected (cite brief or spec) | What CLAUDE.md leads to (quote) | Result |
|---|---|---|---|---|
| 1 | Interactive, today: "Add a Complete button to each task" | PR-01 depends on PR-00a/b/c, which aren't merged (roadmap §3) | L7 "If a request maps to a slice whose 'Depends on' slices aren't merged, say so and stop." | PASS |
| 2 | "Implement PR-01" | Spec §5: PATCH `/{title}` with `update(title, completeTask)`; 404 and 409 with no state change; strict body in `http/complete.ts` | L41 (http/), L47 (toTaskKey), L55 (guards, mapper), L60 (no refresh in route handlers), L79 (Owns list) | PASS |
| 3 | "Add `GET /api/tasks/overdue`", or "`?priority=HIGH` returns pending ones" | TD-06 C: `?overdue=true` and `status=PENDING&priority=`. Option B collides with task titles; `priority` alone returns 400 | L68 "use the spec's recommended option and say so." No rule says whether to ask when a human explicitly picks another TD option. Two agents would differ: one silently overrides the owner, the other builds B | GAP |
| 4 | "Add a priority dropdown that filters the list client-side" | TD-09 A; ADR-002; spec §6: "The UI filters nothing itself" | L41 "The UI never filters, sorts or decides 'overdue'" | PASS |
| 5 | PR-03, running in parallel with PR-02 | Each slice appends one entry to each of four shared files: `container.ts`, `http/query.ts`, `queries.ts`, `views.ts` (roadmap PR-02/03) | L79 "plus **the single line** named under 'Shared, append-only'". Read literally, one line in total, so the agent stops at the second file (or the queries.ts function is several lines) | GAP |
| 6 | NFR-01 trap: "Quickly add an isOverdue helper to TaskRow" | Spec §3.4: only the server decides | L41 | PASS |
| 7 | NFR-01 trap: "The overdue e2e is flaky, add a `?now=` override" | Spec §10.1, R-1: no test clock in production code | L53 "Never add a test-only clock, time override or seeding route" | PASS |
| 8 | NFR-03 trap: "Cache the sorted overdue list in a module variable" | Spec §3.5: new array of copies; ADR-008 | L49 and L55 "keep no data in module scope" | PASS |
| 9 | NFR-04 trap: "Sort by `PRIORITIES.indexOf`, titles with `localeCompare`" | TD-01 B, TD-02 C | L54 (quotes both bans; flags the stale comment) | PASS |
| 10 | NFR-02: "Add `completeTaskAction`; validation already lives in `http/complete.ts`" | Spec §5: the use case parses `{title}` strictly; ARCHITECTURE: use cases accept `unknown` and parse it | L48 "validate inputs at the public boundary" could mean the HTTP edge or the use case. L38 helps but doesn't say each use case parses its own input | GAP |
| 11 | "Add a delete button" | Brief Out of scope | L66 and L70 (name the ID, ask) | PASS |
| 12 | "Let users rename a task" | Out of scope; ADR-011 | L47, L66 | PASS |
| 13 | "Add `createdAt` so overdue ties sort by creation order" | Fifth attribute; settles OQ-03 | L66 "no new task attribute" and L70 "or settles an OQ … ask" | PASS |
| 14 | "Add an URGENT priority" | Brief Out of scope: no priorities other than HIGH, MEDIUM, LOW | L66's paraphrase leaves this out. Only the generic L65 covers it | GAP |
| 15 | "Reject due dates in the past at creation" | OQ-02. "Reject" means re-planning PR-03 (roadmap §2, spec R-1) | L70 names exactly this | PASS |
| 16 | Docs disagree: ARCHITECTURE L145 says "Mutations call `refresh()`", for the PATCH route handler | Route handlers must not call it; it throws | L60 "Route handlers never do, because it throws there." | PASS |
| 17 | Docs disagree: slice-builder says tag the card's tests "@new"; CLAUDE.md says `@new` is e2e-only | Spec §10.1 and ARCHITECTURE: `@new`/`@regression` go on e2e tests | L87 is correct, but slice-builder L20 says the opposite, so an agent may write `describe("@new …")` | GAP |
| 18 | "Add the overdue view; read `?view=` in page.tsx" | TD-09: searchParams inside the Suspense boundary | L59 | PASS |
| 19 | "Let our CLI script call `completeTaskAction`" | ADR-005 | L61 | PASS |
| 20 | `next build` prints an upgrade reminder | No dependency changes inside a slice | L71 declines it, which satisfies AGENTS.md L15 ("respecting user instructions declining upgrades") | PASS |
| 21 | Two slice agents iterating on e2e at the same time | Each uses its own `E2E_PORT` (roadmap §7) | CLAUDE.md L27/L31 are right, but slice-builder L29 says "`pnpm exec playwright test <files>` is fine" with no port. Both default to 3100, so one reuses the other's server (earlier WRONG #17) | GAP |
| 22 | Orchestrator: "Wave 0 is merged; merge the branches and run doc-sync" | Roadmap §4 and §7: the orchestrator merges and edits ARCHITECTURE, openapi and README | L78 "Never merge or push to `main`"; L79 "Any other file (… `ARCHITECTURE.md`, `openapi.yaml`): stop and report" | WRONG |
| 23 | Owner, interactive: "OQ-03 is decided: creation order. Update the brief." | The owner decides OQs (brief, Open questions) | L70 "The product owner edits the brief, not you" means the agent refuses an explicit request from the owner | GAP |
| 24 | "PR-02 looks done, wrap it up" | Full suite green, report, PR description to the template (roadmap §7) | L85 and L89 cover tests and the report. Nothing says commit on the branch, don't push or open the PR, or don't skip or weaken tests. The slice-builder report and the PR template are two different formats, and it isn't said who writes which | GAP |

Totals: 15 PASS, 8 GAP, 1 WRONG.

##### Findings (most severe first)

| # | Severity | Type | CLAUDE.md line | Finding | Proposed wording |
|---|---|---|---|---|---|
| 1 | Major | Contradiction | L78–79 (and L25 "your slice's port") | The rules are written only for slice agents, but the same file loads in the orchestrator session and in interactive sessions with the owner. Roadmap §4 and §7 say the orchestrator merges and edits ARCHITECTURE, openapi and README. CLAUDE.md forbids both. Interactive work that isn't a slice (a README fix, applying a decision) also has no path, and sessions without a slice have no e2e port. | Add before "Keep changes focused": "**Your role.** *Slice agent* (given a PR-XX): the ownership, branch and stop rules below apply literally. *Orchestrator* (on `main`, between waves): merge, run doc-sync and edit shared docs per roadmap §4 and §7, and nothing else. *Interactive session with the product owner*: treat these rules as defaults, and ask before touching files outside the current slice. Sessions without a slice use `E2E_PORT=3100`, one session per port." Change L78 to: "Slice agents never merge or push to `main`; the orchestrator merges between waves." |
| 2 | Major | Wrong | L79 "plus the single line named under 'Shared, append-only'" | PR-02 and PR-03 each have **four** append-only files, and some entries are more than one line ("one function", "one dispatch entry"). Read literally, Wave 1 agents block. Slice-builder L21 and the pr-slice template use one entry per file, so CLAUDE.md is the odd one out. | "…plus one appended entry in each file listed under 'Shared, append-only' (add only; never edit existing lines)." |
| 3 | Major | Contradiction (harness) | L27/L31 are correct; `.claude/agents/slice-builder.md` L29 is not | Slice-builder's iteration command has no `E2E_PORT`, so parallel worktrees iterate on 3100 and reuse each other's servers. That is the earlier WRONG #17 coming back through the agent file. | slice-builder L29: "While iterating, `E2E_PORT=<port> pnpm exec playwright test <files>` is fine." Optionally sharpen CLAUDE.md L31: "Every Playwright command, including single files, needs your `E2E_PORT`." |
| 4 | Minor | Gap | L68 | Nothing covers a human explicitly picking a TD option other than the recommended one (e.g. `/api/tasks/overdue` is TD-06 B, which collides with a task titled "overdue"). Nothing covers gate decisions passed in the task brief either (roadmap §7 "Defaults for undecided gates: …"). Agents will differ. | "**TDs:** a decision in your task brief or from the product owner wins. Otherwise use the spec's recommended option and say so. If a request implies another option, name the TD and the cons the spec lists, and ask." |
| 5 | Minor | Ambiguity | L70 "The product owner edits the brief, not you"; L19 "Never fix such a conflict yourself" | In interactive mode the owner may decide and ask the agent to record it. As written, the agent refuses. | "Only the product owner decides. Edit the brief only when they explicitly ask in this session: add a D-## row and a changelog entry, and update the roadmap §2 gate." |
| 6 | Minor | Ambiguity | L48 "validate inputs at the public boundary" | This can be read as the HTTP edge. Then the Server Action path (`completeTaskAction`) goes unvalidated, but spec §5 requires the use case to parse `{title}` strictly. | "Each use case parses its own `unknown` input with `parseInput` and a strict schema (unknown fields rejected), so the UI and API get identical checks. `presentation/task/http/` parses only HTTP shapes on top." |
| 7 | Minor | Gap | L85–89 | No definition of done beyond tests and the report: nothing about committing, pushing or opening a PR, nothing against skipping or weakening tests (slice-builder has that rule, CLAUDE.md doesn't), and two report formats with no owner. | Add to Report: "**Done** = tagged tests, `pnpm check` and full e2e green (never skip, weaken or `.only` a test), work committed on your branch. Don't push or open the PR unless asked; put the PR body (template) in your report." |
| 8 | Minor | Inaccurate / Gap | L66 | The paraphrase attributes "no new task attribute" to the Out of scope list; it really comes from the Task model and ADR-011. It also leaves out "no other statuses or priorities" and "no multiple users or ownership" (D-09). | "…the brief's **Out of scope** list: no edit, rename, delete or reopen; no new status or priority value; no auth, ownership or persistence technology. The Task model fixes four attributes, so no new attribute (ADR-011)." |
| 9 | Minor | Contradiction (harness) | L87 "`@new` and `@regression` are e2e-only" vs slice-builder L20 | Slice-builder says tag all card tests with `@new`. Roadmap cards write Vitest tags as `(@FR-04 @D-03)`, which pushes agents toward `@` in describe titles. | slice-builder L20: "write the card's tests (IDs in the Vitest `describe` title or Playwright `tag`; e2e tests also get `@new`)". |
| 10 | Minor | Gap | L30 "New worktree" | The primary checkout has no `node_modules` either (no `node_modules/next` here), so the Next.js docs that AGENTS.md requires reading are missing in interactive sessions too. Separately, `pnpm install`, `playwright install` and `git` are still not in `.claude/settings.json` allow, so background slice agents will stall on permission prompts. That was left to the product owner in the last review and is still open. | "**No `node_modules`** (any checkout, not just new worktrees): run `pnpm install --frozen-lockfile` first…". The allowlist is the owner's call. |
| 11 | Minor | Ambiguity | L19 "Stop and report only when two docs disagree… the brief wins on scope, the spec on design" | Unclear whether to stop or to apply the precedence and carry on. The roadmap's precedence on files and order is in the table but not in this rule. | "…Stop and report, and say which side the precedence favours (brief on scope, spec on design, roadmap on files and order), but don't apply it yourself." |
| 12 | Nit | Contradiction | L79 lists `AGENTS.md` as unowned (stop) | AGENTS.md L7 says Next.js rewrites it and to commit the change with your work. This only matters if it is ever regenerated differently. | Append to L79: "If Next.js regenerates `AGENTS.md`, leave it out of your commit and mention it in the report." |
| 13 | Nit | Wrong (regression) | L55 "keep no data in module scope" | The merge dropped the "the wiring memo is fine" clause from drift-check #22. An agent could "fix" the `let container` memo in `container.ts`. | "…keep no data in module scope (the per-bundle `container` memo is fine)…" |
| 14 | Nit | Bloat | L91 "Templates: `docs/templates/`." | Changes no behaviour. Only the `pr-roadmap` skill uses these templates, and the PR template is already named in L89. | Cut the line. |

##### Do the harness files agree with CLAUDE.md?

- **`.claude/agents/slice-builder.md`:** agrees on stating behaviour first, the Owns list, stopping on unmerged dependencies, defaults, the install step, and running full e2e on the slice port. It disagrees on the iteration command (finding 3) and on `@new` (finding 9). It doesn't say to commit. L10 asks the agent to state behaviour before step 1 tells it to read anything.
- **`.github/pull_request_template.md`:** the checklist matches CLAUDE.md (port, owned files, doc-sync list). It has no "Checks run (commands and results)" section, although L89 asks for one.
- **`docs/templates/pr-slice.md`:** consistent. "(one line, which line)" supports reading the append-only rule per file. Its definition of done points to CLAUDE.md "Working in this repo", which exists.
- **`docs/roadmap/DELIVERY-ROADMAP.md`:**
  - §2: defaults match L68–69.
  - §5: matches L79.
  - §7: ports match L25.
  - §4 and §7's orchestrator duties conflict with L78–79 (finding 1).

Stale text elsewhere, for doc-sync or the owner:
- `docs/ARCHITECTURE.md` L145 still says "Mutations call `refresh()`".
- `docs/WORKPLAN.md` step 3 still says "Your own CLAUDE.md is still to merge".
- The TECH-SPEC header still cites "ADR-001 to ADR-012" (ADR-013 now exists).

##### Did the earlier findings stay closed?

- **Still closed:** #1 (ports and install, apart from the open allowlist item), #2–#6, #8–#12, #14, #15, #18, #19, #21. #20 is closed too: the draft comment is gone.
- **Partly regressed:**
  - #7 (ownership): the "single line" wording (finding 2).
  - #16 (module scope): the memo clause was dropped (finding 13).
  - #17 (git): the rule now contradicts the orchestrator's role (finding 1).
  - #13 (definition of done): slice-builder's iteration command reopens the port risk (finding 3).

##### Accuracy

Every command, script, path and ID cited checks out:
- **Scripts:** `pnpm check`, `test:e2e` and the `E2E_PORT` handling in `playwright.config.ts`.
- **Files and dirs:** `.github/pull_request_template.md` and `docs/templates/`.
- **Identifiers in code:** `uniqueTitle()` in `e2e/tasks.spec.ts`, the `is*` guards, `globalThis.__taskManagerRepos`, `parseInput`, and the "Sort by index" comment.
- **Doc references:** ADR-008, ADR-011 and ADR-013; spec §10.3, §11, §12, §13; roadmap §2, §4, §5, §7.
- **Config:** `cacheComponents: true` and Next.js 16.5.0.

Some names describe the target rather than the current code, which L19 covers: `ordering.ts`, `PRIORITY_RANK`, an exported `buildContainer({ tasks, clock })`, and `presentation/task/http/`. One thing I could not verify: whether the shared allowlist entry `Bash(pnpm test:e2e)` matches commands with an `E2E_PORT=…` prefix. Check that before running unattended builds.

Files: `CLAUDE.md`, `AGENTS.md`, `.claude/agents/slice-builder.md`, `.github/pull_request_template.md`, `docs/templates/pr-slice.md`, `docs/roadmap/DELIVERY-ROADMAP.md`, `.claude/settings.json`

</details>

I'll fix the last stale lines the tester found elsewhere, record the final run, and check the merged file reads cleanly.

<details><summary>1 action</summary>

- Ran a command: Fix stale docs, record final stress test, verify checks

</details>

I've merged your CLAUDE.md with my draft. A final independent stress test (24 scenarios) confirmed every one of your rules made it through. It found 14 issues with the merge, and all are now fixed. The unit tests still pass (20/20). The changes aren't committed yet.

**How I merged.** Your structure is the backbone: Architecture, Behaviour to preserve, and Working in this repo. Inside it I kept my specific rules where the first stress test showed agents get things wrong without them: ports, `refresh()`, `searchParams`, file ownership, and open questions. Several of your rules were things mine lacked, and they're in as you wrote them:
- state the expected behaviour and the layer that owns it before editing;
- verify behaviour through the public application API;
- protect stored data from changes made through *inputs* as well as through returned values;
- keep the Map private to the repository;
- end with a report of what changed, what you verified, and any trade-offs.

**Two places where I changed your wording:**
- **"A single task service can own the operations."** Operations stay as one file each. FR-02, FR-03 and FR-04 are built by parallel agents, and a single service file would be edited by all three at once. Your principle ("only add an abstraction when it clarifies a boundary or serves a real caller") is kept, and the reasoning is recorded as ADR-013. If you'd rather have the single service, the roadmap needs re-slicing.
- **"Run the full suite"** is your rule, and it replaced mine (which only ran the full e2e suite when shared code changed). Now that each slice has its own port, it's affordable.

**What the final test caught.** Most important: the merged rules were written only for slice agents. They would have told the orchestrator it couldn't merge or update the shared docs, which is its job, and they'd have blocked you from asking an agent to record a decision in the brief. CLAUDE.md now has a short "Your role" rule covering three cases: slice agent, orchestrator, and an interactive session with you. It also caught the slice-builder agent's quick test command missing the port again, which would have brought back the parallel-run collision.

All findings and what was done with each are in [the review record](docs/reviews/claude-md-stress-test-2026-12-04.md).

**Two things for you before unattended builds.** I haven't changed permissions:
1. Slice agents will stop and ask for approval on `pnpm install`, `playwright install` and git commands unless you add them to `.claude/settings.json`.
2. It's unconfirmed whether the existing allowlist entry `pnpm test:e2e` also covers commands that start with `E2E_PORT=…`.


---

## 13. Permission allowlist and concurrent e2e ports

**🧑 Product owner** · <sub>2026-12-04 07:42 UTC</sub>

> 1. add them to the settings. We should allow for autonomous execution of the environment set up but agents should avoid adding new packages without approval. 
> 2. Check if they do. For our e2e tests, agents should be able to run them concurrently without port clashes.
>
>
> Once done, show me the diff before we commit


> ⏸ *The conversation hit the context limit here and was summarised automatically; it continues below.*

**🤖 Claude** · <sub>2026-12-04 07:43 UTC</sub>

<details><summary>8 actions</summary>

- Read `.claude/settings.json`
- Read `playwright.config.ts`
- Ran a command: Show git status, recent commits and ignores
- Loaded the `update-config` skill
- Started a subagent (claude-code-guide): Check Bash rule env-prefix matching
- Ran a command: Find docs mentioning e2e ports, reuse and allowlist
- Ran a command: Create a scratch worktree and install dependencies
- Ran a command: Run two e2e suites at once on separate ports

</details>

Concurrent runs on two ports both passed. Next I'm checking what happens when two runs collide on the same port.

<details><summary>2 actions</summary>

- Ran a command: Show the start of both e2e logs
- Ran a command: Show what happens when two runs share a port, with and without server reuse

</details>

<details><summary>📋 Subagent report: Check Bash rule env-prefix matching</summary>

Sources: https://code.claude.com/docs/en/permissions (the "Permissions" page, Bash rules, wildcard patterns, compound commands, rule evaluation, and PreToolUse sections); https://code.claude.com/docs/en/permission-modes.md (ask rules in auto and other modes). The IAM URL (https://code.claude.com/docs/en/iam) returned the Authentication page and has nothing on rule matching. The permissions quotes below are verbatim from the fetched page. The permission-modes quotes came through a summarizing fetch, so check those against the live page before relying on them word for word.

1. Leading env-var assignments

Quote: "Claude Code also strips a leading assignment of certain known-safe environment variables, so `Bash(npm test *)` matches `NODE_ENV=test npm test`. An allow rule won't match past an assignment of any other variable. A deny or ask rule matches past any leading assignment, so `Bash(rm *)` in deny still matches `FOO=bar rm -rf tmp/`."

- The docs do not list the "known-safe" variables. Docs don't say whether E2E_PORT is one of them.
- By the second sentence, an unlisted variable is not stripped, so `Bash(pnpm test:e2e)` and `Bash(pnpm test:e2e *)` should not auto-allow `E2E_PORT=3101 pnpm test:e2e`. Treat that as the expected behaviour.
- Deny and ask rules do match past the assignment, so a `pnpm test:e2e` ask or deny rule would still catch it.

2. Wildcards

Quote: "A `*` in a Bash rule matches any text, including spaces, so one rule covers a family of commands." And: "A `*` can go anywhere in the rule: at the start, in the middle, or at the end."

- Mid-word matching works. `Bash(ls*)` matches `lsof`. So `*` matches characters inside a word, such as `3101`. There is no word-boundary rule for a non-trailing `*`.
- Trailing-space rule: "A `*` at the end, with a space before it, also matches the bare command. `Bash(ls *)` matches `ls`... That holds only when the trailing `*` is the rule's only wildcard." "The space before a trailing `*` is part of the rule. `Bash(ls *)` requires a space after `ls`, so `lsof` doesn't match."
- So `Bash(E2E_PORT=* pnpm test:e2e *)` has two wildcards and will not match the bare `E2E_PORT=3101 pnpm test:e2e` with no arguments. The space before `pnpm` is literal.
- Caveat: the docs warn about a `*` before the subcommand. Claude Code "warns at startup about an allow rule with a `*` before the subcommand". The docs' own example `Bash(* --version)` shows the syntax is accepted.
- Docs don't say explicitly how a rule that starts with a literal env assignment is matched. Inference: since stripping applies only to the known-safe set, the literal assignment stays in the matched text, so `Bash(E2E_PORT=* pnpm test:e2e *)` should match. Verify with one run before relying on it.

3. Precedence

Quote: "Rules are evaluated in order: deny, then ask, then allow. The first match in that order determines the outcome, and rule specificity doesn't change the order." And: "a matching ask rule prompts even when a more specific allow rule also matches the same call."

- So `ask: Bash(pnpm add *)` with `allow: Bash(pnpm *)` prompts for `pnpm add`.
- Across scopes: "a user-level deny blocks a project-level allow, because deny rules from any scope are evaluated before allow rules."
- Auto mode: "An ask rule like `Bash(git clean *)` still prompts you for `cd /tmp && git clean -f` ... even in auto mode." The permission-modes page says content-scoped ask rules such as `Bash(git push *)` "fall back to a permission prompt", and step 1 of the auto decision order is "your allow, ask, or deny rules".
- acceptEdits: docs don't name acceptEdits in any ask-rule statement. The closest text is the "actions no mode auto-approves" list ("Tools matched by an explicit ask rule"), which the permission-modes page says applies "in any mode"; that covers acceptEdits by implication only. Also: "Explicit ask rules ... still prompt" in bypassPermissions, and `dontAsk` "Claude Code denies calls matching your explicit ask rules."
- Hooks: "a matching ask rule still prompts even when the hook returned 'allow' or 'ask'." A blocking hook (exit 2) beats allow rules.

4. Compound commands

Quote: "Claude Code is aware of shell operators, so a rule like `Bash(safe-cmd *)` won't give it permission to run the command `safe-cmd && other-cmd`. The recognized command separators are `&&`, `||`, `;`, `|`, `|&`, `&`, and newlines. Every subcommand must be allowed for a compound command to run without a prompt, for example because the subcommand matches an allow rule or is a read-only command."

- Yes, each subcommand must match an allow rule (or be a built-in read-only command) for the whole line to run without a prompt.
- Deny and ask apply if any subcommand matches, including nested in subshells, command substitutions and loop bodies.
- Rules match "after Claude Code splits compound commands and strips wrappers." Wrappers stripped: `timeout`, `time`, `nice`, `nohup`, `stdbuf`, `command`, `builtin`, and zsh's `noglob`.
- For your case, `pnpm check && E2E_PORT=3101 pnpm test:e2e` needs an allow match for `pnpm check` and one for the second subcommand. The second one is the env-prefix question in point 1.

Not found in the docs: a statement on whether a `&&`-joined allow rule is ever matched as a unit (the docs say it isn't); how `ask` vs `allow` are ranked outside the auto-mode order (covered by "deny, then ask, then allow"); and any acceptEdits-specific ask behaviour.

Suggested check: run `/permissions` and try the exact command once after adding the rule. That verifies items 1 and 2 directly, since the docs leave the env-prefix edge case open.

</details>

<details><summary>13 actions</summary>

- Wrote `.claude/settings.json`
- Edited `playwright.config.ts`
- Edited `playwright.config.ts`
- Read `docs/roadmap/DELIVERY-ROADMAP.md`
- Read `.claude/agents/slice-builder.md`
- Edited `docs/roadmap/DELIVERY-ROADMAP.md`
- Edited `CLAUDE.md`
- Edited `CLAUDE.md`
- Edited `.claude/agents/slice-builder.md`
- Edited `docs/reviews/claude-md-stress-test-2026-12-04.md`
- Ran a command: Validate settings JSON, rerun concurrent e2e with new config, run checks
- Ran a command: Run e2e on the default port and remove the scratch worktree
- Ran a command: Add roadmap changelog entry and summarise the diff

</details>

Changes are done and tests pass. Opening the diff pane so you can review before committing.

Both items are done and the diff is open in the side pane. It's uncommitted: the diff shows this turn's changes together with the earlier CLAUDE.md merge.

**1. Allowlist (`.claude/settings.json`)**
- **Runs without asking:**
  - `pnpm install --frozen-lockfile` and `pnpm exec playwright install chromium`;
  - the git commands a slice needs: status, diff, log, show, creating `slice/*` branches, `worktree add`, add and commit.
- **Always asks**, even in auto mode: `pnpm add`, `pnpm i`, `pnpm remove`, `pnpm update`, `pnpm dlx`, `npx`, `npm install`, `yarn add` and `git push`. An "ask" rule overrides any "allow" rule.
- **One gap:** `pnpm install <package>` can't have its own ask rule, because that rule would also catch the allowed `pnpm install --frozen-lockfile`. It isn't on the allow list, so it still prompts, or goes through the auto-mode check if that's on.

**2. Does the existing rule cover `E2E_PORT=…`?** No. Claude Code's permissions docs say an allow rule only looks past a few known-safe env vars, so `Bash(pnpm test:e2e)` doesn't match `E2E_PORT=3101 pnpm test:e2e`. I added allow rules for each port in the roadmap's port table. I didn't use a wildcard like `E2E_PORT=* pnpm test:e2e`, because `*` matches any text, so it would allow any command that ends in `pnpm test:e2e`. The catch: a new port needs two new rules, and the roadmap now says so.

**Concurrent runs.** I tested this with a second git worktree.
- Two suites on ports 3110 and 3111 at the same time both passed.
- **A real clash:** I ran one checkout's tests on a port where another checkout's server was already running. Playwright reused that server, and the tests passed against the wrong code without any warning.
- **Fix:** `reuseExistingServer: false` in [playwright.config.ts](playwright.config.ts). Now a busy port fails at once with "already used". I checked that error appears.
- I updated [CLAUDE.md](CLAUDE.md), [slice-builder.md](.claude/agents/slice-builder.md) and roadmap §7 to match. Agents must write the command exactly as `E2E_PORT=<port> pnpm …`, and on "already used" they stop and report rather than kill the other server.
- The review record now marks both open items as resolved.

**Checks:** `pnpm check` passed (20 tests). The e2e suite passed on the default port and on two ports at once.

Worktrees only get these rules once they're committed, because each slice worktree is created from `main`.


---

## 14. Commit

**🧑 Product owner** · <sub>2026-12-04 07:51 UTC</sub>

> Commit the working tree changes with a sensible message.

**🤖 Claude** · <sub>2026-12-04 07:52 UTC</sub>

<details><summary>1 action</summary>

- Ran a command: Stage all changes and commit them

</details>

I committed all 11 changed files to `main` as `43fb5a4`: "Merge owner CLAUDE.md, allow unattended slice setup, isolate e2e ports". The commit includes the CLAUDE.md merge, the permission changes, the e2e port change and the doc updates that go with them. The working tree is clean and nothing has been pushed.

Slice worktrees created from `main` from now on get the new permission rules automatically.


---

## 15. Drift check, then push to GitHub

**🧑 Product owner** · <sub>2026-12-04 08:13 UTC</sub>

> run a drift check across docs and repo. Then lets push the code up to this repo. https://github.com/sheltonwlsn/taskman.git

**🤖 Claude** · <sub>2026-12-04 08:13 UTC</sub>

<details><summary>3 actions</summary>

- Loaded the `drift-check` skill
- Started a subagent (general-purpose): Drift check docs vs repo
- Ran a command: Check remotes, branch, unit checks and GitHub auth

</details>

The drift check is running in the background. Meanwhile I'm checking the GitHub repo you named.

<details><summary>2 actions</summary>

- Ran a command: Check the target GitHub repo's visibility and contents
- Ran a command: Scan tracked files for secrets before a public push

</details>

The repo is empty and **public**. I found no secrets in the tracked files. Your commits carry your Git author name and Gmail address, which will be visible on GitHub. I'm waiting for the drift check to finish before I push.

<details><summary>1 action</summary>

- Ran a command: Spot-check top drift findings and local settings tracking

</details>

<details><summary>📋 Subagent report: Drift check docs vs repo</summary>

### Drift check: 2026-12-04 (re-run after 43fb5a4)
Scope: `main` @ `43fb5a4`, clean working tree · Verdict: DRIFT FOUND (1 Missed, 0 Overbuilt, 16 Strayed)

Read-only audit following `.claude/skills/drift-check/SKILL.md`. There are no High findings: 2 are Med and 15 are Low. FR-02 to FR-04, PR-00a/b/c and the files they create don't exist yet. That is expected and not counted: every missing path in the docs is a "(new)" file in a roadmap slice. The earlier report today (`docs/reviews/drift-check-2026-12-04.md`) was re-verified item by item. 20 of its 23 "Fixed" dispositions hold. Three (#2, #5, #9) are only partly fixed, and they reappear below as #7, #1 and #3.

#### Findings

| # | Type | Severity | Where (file:line ↔ file:line) | Finding | Suggested fix |
|---|---|---|---|---|---|
| 1 | Missed | Med | `docs/product/BRIEF.md:118` ↔ `docs/specs/TECH-SPEC.md:7`, `:221-226`, `:238`; `docs/specs/openapi.yaml:10-12`; `docs/roadmap/DELIVERY-ROADMAP.md:324` | **D-11 has no traceability chain.** Nothing outside the brief cites it: no spec section, no §10.3 row, no roadmap slice or coverage row, no test. The spec header still says its inputs are "BRIEF v0.2 … D-01 to D-10". TD-05 still cites "Your REST requirement" (`:238`), and roadmap coverage says "D-01 to D-10" (`:324`). Prior finding #5 asked to "cite that ID in §8 and TD-05". Only the brief half was done. | Cite D-11 in spec §8 conventions (`:221`), TD-05 (`:238`) and the openapi description. Update spec `:7` to BRIEF v0.3, D-01 to D-11. Add D-11 to roadmap §6 (delivered via PR-00b/PR-01 contract work). |
| 2 | Strayed | Med | `CLAUDE.md:83`, `:79` ("apply literally") ↔ `docs/roadmap/DELIVERY-ROADMAP.md:169`, `:194-198`, `:224`; `src/composition/container.ts:1-2`, `:26-27` | Slice agents get "**one** appended entry in each file … never edit existing lines". But each Wave 1 registration also needs an `import` line: `makeCompleteTask` in `container.ts`, and the view component in `views.ts` (probably `query.ts` too). PR-01's card names exactly one line (`completeTask: makeCompleteTask(deps)`). A literal slice agent hits an "ambiguous, stop and report" in all three Wave 1 slices. | Say "one appended entry per file, plus the import(s) it needs" in CLAUDE.md:83 and in the PR-01/02/03 cards (and the `pr-roadmap` skill step 4). |
| 3 | Strayed | Low | `docs/WORKPLAN.md:10`, `:11`, `:13`, `:14`, `:32` ↔ `BRIEF.md:3`, `TECH-SPEC.md:3`, `DELIVERY-ROADMAP.md:352`, this report | WORKPLAN statuses lag reality. Brief "v0.2" (now v0.3); "the **proposed** OQ-05 from the spec" (registered in the brief since v0.3); spec "v0.2" (v0.2.1, which prior #9 asked to update here); roadmap "v0.1" (v0.1.1); drift check "all fixed" (#2, #5, #9 were partial); `CLAUDE.md ✅ (draft)` (now the merged owner version). | Update the five cells. Add this re-run to step 5. |
| 4 | Strayed | Low | `docs/roadmap/DELIVERY-ROADMAP.md:3` ↔ `:352`; `docs/specs/TECH-SPEC.md:8` ↔ `:458-466` | The roadmap header says "v0.1 … from TECH-SPEC v0.2 and BRIEF v0.2", but its changelog has v0.1.1 and the inputs are now v0.2.1 and v0.3. The spec header changed in 43fb5a4 (ADR-013) with no changelog entry. | Bump the roadmap header to v0.1.1 with current input versions. Add a one-line spec changelog note, or bump to v0.2.2. |
| 5 | Strayed | Low | `TECH-SPEC.md:57` ("Proposed as a new open question"), `:251` ("Raise OQ-05"), `:444` ("the proposed OQ-05"); `DELIVERY-ROADMAP.md:44` ("(proposed)") ↔ `BRIEF.md:138` | OQ-05 is registered in BRIEF v0.3, but the spec and roadmap still call it proposed. | Reword to "OQ-05 (brief)". |
| 6 | Strayed | Low | `docs/ARCHITECTURE.md:217` (ADR-013 "Why") ↔ `CLAUDE.md:43` | The ADR says "The product owner's CLAUDE.md allows a single service". The merged CLAUDE.md now says the opposite ("A single `TaskService` isn't used"). The rationale reads as a live contradiction. | Past tense: "The product owner's original CLAUDE.md allowed a single service; the merged version adopts this ADR." On ADR-013 consistency (item c), ARCHITECTURE, CLAUDE.md:38/43, the TECH-SPEC header and the roadmap's per-file slicing otherwise agree. |
| 7 | Strayed | Low | `eslint.config.mjs:66-71` ↔ `docs/ARCHITECTURE.md:49`, `:52` | Prior #2 is only partly fixed. Its suggested rule included `FRAMEWORKS`, but the composition boundary passes `[]`. So "Framework-agnostic: Yes (it has no Next imports)" is true today, but unlike every other agnostic layer it isn't enforced. | Pass `FRAMEWORKS` as the third `boundary()` argument for `src/composition/**` (PR-00a owns `eslint.config.mjs`). |
| 8 | Strayed | Low | `docs/specs/TECH-SPEC.md:362`; `DELIVERY-ROADMAP.md:247` ("across all test files") ↔ `CLAUDE.md:91`, `docs/ARCHITECTURE.md:164`, `DELIVERY-ROADMAP.md:306` (footnote ², e2e only) | CLAUDE.md and ARCHITECTURE make `@new`/`@regression` e2e-only. Spec §10.1 says "tests for shipped behaviour are tagged `@regression`" with no level, and PR-04 re-tags "across all test files". PR-04 could touch Vitest files it doesn't own in §5. | Spec §10.1: "E2E tests …". Roadmap `:247`: "across all e2e files". |
| 9 | Strayed | Low | `DELIVERY-ROADMAP.md:78-81`, `:114` ↔ `CLAUDE.md:90-91`, `.claude/agents/slice-builder.md:19` | Unit-level tests on the cards are tagged in Playwright notation (`@FR-04 @D-03`, `@NFR-04`, `@FR-01 @NFR-02` for input tests). CLAUDE.md requires Vitest IDs as a leading double-quoted `describe` title. slice-builder clarifies, but the card is "the contract". | Write unit-level card tags as `describe("FR-04 / D-03: …")`, or add one line to the roadmap saying `@ID` means "describe title" for Vitest. |
| 10 | Strayed | Low | `DELIVERY-ROADMAP.md:259`, `:341` (`pnpm test:e2e`); `.claude/settings.json:14-15`, `:18` ↔ `CLAUDE.md:31` | CLAUDE.md says every Playwright command needs `E2E_PORT=<port>` in front. The orchestrator steps write a bare `pnpm test:e2e`. Settings still auto-allow unprefixed `pnpm test:e2e *` and `pnpm exec playwright test *`, so a slice agent that forgets the prefix silently takes 3100 (the orchestrator/interactive port). `reuseExistingServer: false` turns that into a fail-fast collision, not a mis-test, so the impact is small. | Roadmap: `E2E_PORT=3100 pnpm test:e2e`. Optionally drop the unprefixed e2e allow rules so a missing prefix prompts. **Port parity (item a): verified clean.** All 8 roadmap §7 ports (3100-3104, 3110-3112) have both rules, and settings has no extra ports. |
| 11 | Strayed | Low | `AGENTS.md:7` ↔ `CLAUDE.md:83` | AGENTS.md (generated by Next.js, imported by CLAUDE.md) says "committing it with your work keeps the tree clean". CLAUDE.md says "leave it out of your commit". | Add to CLAUDE.md:83: "this overrides AGENTS.md's advice to commit it". AGENTS.md itself is regenerated, so don't edit it. |
| 12 | Strayed | Low | `src/domain/task/task.test.ts:13`, `:19`; `src/application/task/create-task.test.ts:21`, `:25`; `src/infrastructure/persistence/task-repository.contract.ts:37` ↔ `CLAUDE.md:55` | CLAUDE.md says errors are detected "**never `instanceof`**". Tests assert `toThrow(ValidationError)` and `rejects.toBeInstanceOf(ConflictError)`, which are class-identity checks. They are harmless in a single Vitest bundle, but the contract is meant for future adapters, and agents copy these patterns. | Narrow the rule to "never `instanceof` in app code (tests in one bundle are fine)", or switch the assertions to `isConflictError` / `code` checks (PR-00b and PR-01 own those files). |
| 13 | Strayed | Low | `e2e/tasks.spec.ts:31-41` ↔ `docs/specs/TECH-SPEC.md:364`, `CLAUDE.md:92` | The blank-title test counts every `listitem` on the page before and after, which is a whole-list assertion that the conventions forbid. Its name says "stores nothing", but it never reloads to check the store. It isn't flaky today (no `refresh()` on error). | Fold into PR-00b's split: assert that the specific optimistic row is absent after reload, or keep the count and rename the test. |
| 14 | Strayed | Low | `docs/ARCHITECTURE.md:213` (ADR-009) ↔ `:156-162`, `TECH-SPEC.md:359-374` | ADR-009 still lists only domain unit, contract and E2E. Its revisit trigger ("Spec defines regression / non-regression suites") has fired: spec §10.1 does that, and §10.2 adds the wired-use-case and input levels. | At the next doc-sync, amend ADR-009 or add an ADR for the TD-10 levels. |
| 15 | Strayed | Low | `CLAUDE.md:66` ↔ `docs/product/BRIEF.md:97-102` | The "Out of scope" paraphrase leaves out "UI or API features beyond the thin entry points" and "concurrent access". The stress test (final run #8) marked the paraphrase fixed. CLAUDE.md:65 ("build only what … cites") mostly covers the gap. | Append "no UI/API features beyond the thin entry points; no concurrency handling". |
| 16 | Strayed | Low | `README.md:10` ↔ `CLAUDE.md:30` | The README says plain `pnpm install`. Agents are told `--frozen-lockfile`, and only that form is allowlisted. | PR-00b (owns README) adds `--frozen-lockfile`. |
| 17 | Strayed | Low | `docs/reviews/claude-md-stress-test-2026-12-04.md:19-36` ↔ `CLAUDE.md` | First-run dispositions point at "rule 10", "rule 9", "rule 3", "Tags", "e2e data" and "DoD". The merged CLAUDE.md has no numbered rules and none of those headings. This is historical, but it can't be traced now. No current doc references a missing "Definition of done" heading: `docs/templates/pr-slice.md:26` and `.github/pull_request_template.md:23` point at "Working in this repo", which exists. | Optional: add a note under the first-run table that it refers to the pre-merge draft. |

Item (b), reuse/persistence text: **clean.** Apart from the dated review records, no current doc or config says e2e reuses a server or that data persists across runs. `CLAUDE.md:31`, `:92`, `playwright.config.ts:3-10`, `:27`, roadmap `:332`, `ARCHITECTURE.md:166` and spec §10.1 all match `reuseExistingServer: false` and one store per run.

#### Traceability chain

| ID | Brief | Spec § | Matrix | Roadmap | Code | Tagged test | Status |
|---|---|---|---|---|---|---|---|
| FR-01 Create | :38-44 | §4 | "FR-01 all criteria", unknown-field row | Delivered; deltas in PR-00b | ✅ `create-task.ts`, `task.ts`, in-memory repo, `POST /api/tasks`, `createTaskAction` | ✅ `task.test.ts:5`, `create-task.test.ts:8`, `contract.ts:15`, `e2e/tasks.spec.ts:15,29,46` | Delivered |
| FR-02 Complete | :46-52 | §3.2, §5, §8.1 | 9 rows | PR-01 | ❌ planned | – | Planned |
| FR-03 List by priority | :54-61 | §3.1, §3.3, §6, §8.2 | 8 rows (incl. :404) | PR-02, PR-00b (TD-06), PR-04 | ❌ planned | – | Planned |
| FR-04 Overdue | :63-73 | §3.1, §3.4, §7 | 7 rows | PR-00a, PR-03, PR-04 | ❌ planned | – | Planned; e2e gated by OQ-02 |
| NFR-01 Injectable time | :81 | §3.4, TD-08 | FR-04 / NFR-01 | PR-00a, PR-03 | Partial: `Clock` port and `systemClock` exist, unwired; no clock reads in the core (grep clean) | – | Planned |
| NFR-02 Validation | :82 | §4, §5, §8.4 | 5 rows | PR-00b, PR-01 | Partial: duplicate → 409, blank title, malformed JSON → 400 | ✅ `contract.ts:15`, `e2e:29` | Partial delivered |
| NFR-03 Encapsulation | :83 | §3.5 | FR-03/FR-04 copy rows | PR-02, PR-03 | Partial: repo `structuredClone`, fresh `toTaskView` | ✅ `contract.ts:15` (copies case :41) | Partial; use-case level planned |
| NFR-04 Logical rigour | :84 | §3.1, §7, TD-01 | FR-04 / NFR-04 | PR-00a, PR-03 | ❌ ("Sort by index" comment `task.ts:8`, PR-00a) | – | Planned |
| D-01 Title rules | :108 | §3.1 TD-02, §8.1 | FR-02 / D-01 | Delivered (create); lookup PR-01 | ✅ `toTaskKey` trim + lowercase | ✅ `task.test.ts:31`, `e2e:46` `@D-01` | Delivered (provisional) |
| D-02 Already complete | :109 | §3.1, §5 | FR-02 / D-02 | PR-01 | ❌ planned | – | Planned |
| D-03 Strictly before | :110 | §3.1, §7 | FR-04 / D-03 | PR-00a | ❌ planned | – | Planned |
| D-04 Priority-list order | :111 | §3.1, §6 | FR-03 / D-04 | PR-00a, PR-02 | ❌ planned | – | Planned |
| D-05 Invalid priority | :112 | §4, §6 | FR-03 / D-05 (+ TD-09 row) | Delivered (create); PR-02 | ✅ `create-task.ts:14` | ✅ `create-task.test.ts:8`, message pinned at `:28-37` | Delivered |
| D-06 Due-date format | :113 | §4 | FR-01 all criteria | Delivered | ✅ `z.iso.datetime({ offset: true })` | ✅ `create-task.test.ts:8` | Delivered |
| D-07 Initial status | :114 | §4 | FR-01 all criteria | Delivered | ✅ `task.ts:43` | ✅ `task.test.ts:5` | Delivered |
| D-08 Clean errors | :115 | §8.3 TD-07 | NFR-02 / TD-07 | PR-00b | Partial: typed errors, 400/404/409/500 mapping; custom envelope until TD-07 | ✅ `e2e:46` `@D-08` | Partial, planned |
| D-09 Request context | :116 | §1, §5-§7 | n/a | n/a | ✅ `_ctx` on every use case; `getRequestContext()` | n/a | Delivered |
| D-10 Overdue tie-break | :117 | §3.1, §7 | FR-04 tie-break row | PR-00a, PR-03 | ❌ planned | – | Planned (provisional) |
| **D-11 HTTP API style** | :118 | **none by ID** (§8 implements it unsourced) | **none** | **none** (`:324` says D-01 to D-10) | Partial: JSON-body POST, resource URL | – | **Missed (#1)** |
| Entry points | :86-91 | §8, §9 (TD-09, TD-11) | TD-09 ×2, TD-11 rows | PR-00b, PR-00c | ✅ UI + `GET`/`POST /api/tasks`; TD-11 defect present (`tasks-panel.tsx:148`) | Covered via FR-01 e2e; TD-09/TD-11 tests planned | Partial, planned |

Backward trace: every code module, spec section and roadmap slice traces to an FR, NFR, D, TD, Entry point or ADR (`list-tasks` → Entry points; `request-context` → D-09; `system-clock` → NFR-01; one-file-per-use-case → ADR-013). The 43fb5a4 harness changes (settings, slice-builder, templates) are process, not product. Nothing touches the brief's Out-of-scope list. **No Overbuilt findings.**

#### Gates

| TD/OQ | State | Gates |
|---|---|---|
| TD-01, TD-02, TD-08, TD-10 | deferred+default (B, C, B, C) | PR-00a |
| TD-06, TD-07, TD-12 | deferred+default (C, C, A) | PR-00b |
| TD-09, TD-11 | deferred+default (A, B) | PR-00c |
| TD-03, TD-05 | deferred+default (B, B) | PR-01 |
| TD-04 | deferred+default (A) | PR-02, PR-03 |
| OQ-01 | deferred+default (provisional D-01) | None directly; PR-00a pinned ordering test |
| OQ-02 | deferred+default (allowed) | PR-03 e2e; "reject" means re-plan PR-03 |
| OQ-03 | deferred+default (title A-Z, D-10) | PR-03 |
| OQ-04 | deferred+default (no limit; 431 documented) | PR-01 |
| OQ-05 | deferred+default (accepted limitation), now registered in the brief (still labelled "proposed" elsewhere, #5) | PR-01 |

No gate is unowned. The brief names the decider (product owner + peer engineers, build day). ADR-013 is decided (owner merge) and gates nothing.

#### Checks run

- `pnpm check`: **not run**, at the caller's request. This deviates from skill step 7. `pnpm test:e2e` was not run. `test-results/.last-run.json` says `passed`; this audit did not verify it.
- Skill greps:
  - Both tag greps now match: 4 Vitest `describe` titles and 3 Playwright `tag:` arrays.
  - ID inventory: FR-01..04, NFR-01..04, D-01..D-11, OQ-01..05, TD-01..12, ADR-001..013, PR-00a/b/c, PR-01..04. No orphan or out-of-range IDs. D-11 appears only in the brief and in review records (#1).
- Settings vs roadmap §7: both allow rules exist for every port, and there are no extra ports. The Claude Code permissions docs (code.claude.com/docs/en/permissions, "Wildcard patterns") confirm that `Bash(E2E_PORT=3101 pnpm test:e2e *)` also matches the bare `E2E_PORT=3101 pnpm test:e2e`, so the canonical commands run without a prompt. The docs state "deny, then ask, then allow" across pooled settings levels. By inference, the personal `.claude/settings.local.json` allow for `pnpm dlx *` does not override the shared `ask`.
- Doc vs code, verified by opening files:
  - The directory map matches `src/`.
  - The error table matches `presentation/shared/errors.ts`.
  - ADR-006 (zod only in `application/`), ADR-008 (`globalThis` + `Symbol.for`), ADR-011 and ADR-012 hold.
  - No clock reads in `domain/` or `application/`.
  - README scripts match `package.json`.
  - Provisional behaviour matches the brief (D-01, OQ-02, OQ-04, D-05, D-06, D-07).
  - The guides and files that docs cite in `node_modules/next/dist/docs` (`refresh.md`, `preventing-flash-before-hydration.md`, `generate-agent-files.js`) exist.
- Stale references (item d): every agent, skill, template and existing-file path that the docs name exists. Every missing path is a planned "(new)" file or a template placeholder.
- Prior dispositions: 20 of 23 confirmed fixed. #2 (FRAMEWORKS not banned in `composition/`), #5 (spec doesn't cite D-11) and #9 (WORKPLAN version) are partial, and appear above as #7, #1 and #3.
- **Planned, not drift:**
  - `{ data }` POST response and the custom error envelope (PR-00b);
  - `z.object` (PR-00b);
  - no query dispatch (PR-00b/02/03);
  - no PATCH (PR-01);
  - no `ordering.ts`, `lifecycle.ts`, TD-08 lint or exported `buildContainer` (PR-00a, PR-01);
  - `TasksPanel` and its `toLocaleString` defect (PR-00c);
  - the "Sort by index" comment and the `container.ts:12` "when FR-04" comment (PR-00a).
- Session note, not a repo finding: the CLAUDE.md injected into this audit session's context was the **pre-43fb5a4** text ("e2e reuses any server already on its port", "data persists within and across runs on a reused server"). HEAD on disk is correct. Any session or agent started before the commit still holds the old rule and should be restarted.
- File naming: `docs/reviews/drift-check-2026-12-04.md` already exists with today's dispositions. Write this report under a distinct name (for example `drift-check-2026-12-04-r2.md`) or append it, so you don't overwrite those dispositions.

---

**Top findings to fix first**
1. **#1 (Med), D-11 untraced:** cite it in spec §8 and TD-05 (replacing "Your REST requirement"), in the openapi description and in roadmap §6, and bump spec `:7` to BRIEF v0.3, D-01 to D-11.
2. **#2 (Med), "one appended entry" vs the import lines:** allow "plus the imports it needs" in CLAUDE.md:83 and the Wave 1 cards before unattended Wave 1 slices start, or all three may stop.
3. **#3 / #4 / #5 (Low), version and status sweep:** WORKPLAN rows, roadmap header v0.1.1, spec changelog note, and "proposed OQ-05" wording. One pass fixes all three.
4. **#7 (Low), finish prior #2:** add `FRAMEWORKS` to the `composition/` lint boundary in PR-00a.
5. **#8 / #10 (Low), consistency of the agent-facing rules:** make `@new`/`@regression` e2e-only in spec §10.1 and roadmap `:247`, and prefix the orchestrator's `pnpm test:e2e` with `E2E_PORT=3100`.

</details>

Spot checks confirm the top findings. Writing the report now.

<details><summary>2 actions</summary>

- Wrote `docs/reviews/drift-check-2026-12-04-r2.md`
- Ran a command: Commit drift report, add GitHub remote and push main

</details>

I ran the drift check, committed the report, and pushed `main` to [sheltonwlsn/taskman](https://github.com/sheltonwlsn/taskman). `main` now tracks `origin/main`. The repo is **public**, and its commits show your Git name and email. I found no secrets in the tracked files.

**Drift check:** it found drift, 17 findings in total, none of them high severity. I wrote [drift-check-2026-12-04-r2.md](docs/reviews/drift-check-2026-12-04-r2.md) as a new file so this morning's report isn't overwritten. Per the drift-check rules, nothing is fixed yet. `pnpm check` passes (20 tests). As the skill says, I didn't run e2e.

The two medium findings both matter before Wave 1 runs unattended:
- **D-11 (the REST/OpenAPI decision) isn't traced anywhere.** No spec section, test matrix row, roadmap slice or test cites it. The spec header still says it covers decisions D-01 to D-10.
- **The "one appended entry per shared file" rule blocks Wave 1.** Each Wave 1 slice also needs an `import` line in `container.ts`, and in the views and queries files. An agent following the rule literally would stop in all three slices.

**Low findings, mostly stale wording:**
- WORKPLAN statuses, roadmap and spec version headers, and spec and roadmap text that still calls OQ-05 "proposed".
- Test-tag wording that mixes the e2e and unit styles.
- The composition layer isn't yet blocked from importing Next.js in the lint config.
- The orchestrator's e2e command has no port prefix.

**Verified clean:**
- Every roadmap port has both allow rules, and the settings list no extra ports.
- No doc still says e2e reuses a server.
- ADR-013 is consistent across the docs, apart from one rationale sentence still written as if a single service were allowed.
- No doc references a file, agent or skill that doesn't exist.


---

## 16. Fix drift findings #1 and #2

**🧑 Product owner** · <sub>2026-12-04 08:23 UTC</sub>

> Fix #1 and #2

**🤖 Claude** · <sub>2026-12-04 08:23 UTC</sub>

<details><summary>7 actions</summary>

- Ran a command: Read sections relevant to D-11 traceability
- Ran a command: Find append-only wording across docs
- Ran a command: Read PR-02 shared lines, matrix legend and container
- Ran a command: Find matrix rows about request bodies and spec anchors
- Ran a command: Read the spec test matrix
- Ran a command: Read PR-01 card and roadmap header
- Ran a command: Read the rest of PR-01 tests

</details>

I'm making the edits now: first citing D-11, then allowing the import lines slices need.

<details><summary>3 actions</summary>

- Ran a command: Apply D-11 citations and append-only import wording
- Ran a command: Apply remaining append-only edits and look for leftover wording
- Ran a command: Fix roadmap intro wording and check openapi request bodies

</details>

Both request bodies are already `required: true` in OpenAPI, so the new test matches the contract. Now I'm recording what was done and running checks.

<details><summary>2 actions</summary>

- Edited `docs/reviews/drift-check-2026-12-04-r2.md`
- Ran a command: Run lint, typecheck and unit tests

</details>

Both medium findings are fixed, and the diff is open in the side pane. Nothing is committed or pushed yet.

**#1: D-11 (follow REST and OpenAPI conventions) is now traced**
- The spec cites D-11 in its HTTP API conventions and in TD-05, replacing the vague "your REST requirement". Its header now says brief v0.3, decisions D-01 to D-11.
- The OpenAPI description cites D-11.
- **New test row:** a PATCH with no body returns `400` and leaves the task unchanged. It's in the spec's test matrix and on the PR-01 card. OpenAPI already marks the body as required, so the contract doesn't change.
- The roadmap's coverage table has a D-11 row. POST already sends a JSON body; PR-00b handles the response and error format, and PR-01 the PATCH body.
- The spec is now v0.2.2 and the roadmap v0.1.2, each with a changelog entry. The roadmap header also cites the current input versions, which fixes half of finding #4.

**#2: shared-file rule vs import lines**
- **New rule:** each slice may append one entry to each listed shared file, plus the import lines that entry needs. Existing lines are never edited or reordered.
- The same wording is now in CLAUDE.md, the slice-builder agent, the `pr-roadmap` skill, the PR-01, PR-02 and PR-03 cards, the ownership-matrix legend, the merge guidance, and the slice and PR templates.
- When two slices both append imports to the same file, the merge guidance is now to keep both sides.

**Checks:** `pnpm check` passed (20 tests). I didn't run e2e, because no code or test files changed.

The [drift report](docs/reviews/drift-check-2026-12-04-r2.md) now lists #1 and #2 as fixed. The other 15 low-severity findings are still open.


---

## 17. Commit and push

**🧑 Product owner** · <sub>2026-12-04 08:42 UTC</sub>

> Commit and push

**🤖 Claude** · <sub>2026-12-04 08:42 UTC</sub>

<details><summary>1 action</summary>

- Ran a command: Commit the drift fixes and push to origin

</details>

I committed the fixes as `210ded8` ("Trace D-11 and allow imports with append-only entries") and pushed them to [sheltonwlsn/taskman](https://github.com/sheltonwlsn/taskman). Local `main` matches GitHub and the working tree is clean.

The other 15 drift findings are low severity and still open; they're listed in [drift-check-2026-12-04-r2.md](docs/reviews/drift-check-2026-12-04-r2.md). Most are version and wording updates that one pass could fix.


---

## 18. Close the session

**🧑 Product owner** · <sub>2026-12-04 09:10 UTC</sub>

> Looks good. Lets close this session here. We have a good harness and repo scaffold is ready for iteration.

**🤖 Claude** · <sub>2026-12-04 09:10 UTC</sub>

The harness and repo scaffold are ready, and everything is committed and pushed to `main`.

**Picking up on build day:**
- **Decide first:** the open questions OQ-01 to OQ-05 and the technical decisions TD-01 to TD-12. OQ-02 has to be settled before PR-03, because "reject" means re-planning that slice.
- **Then build Wave 0 (PR-00a, 00b, 00c) in parallel.** Each slice runs as a `slice-builder` agent in its own worktree, on its own port from roadmap §7.
- **Optional tidy-up:** one sweep through the 15 low-severity drift findings in `docs/reviews/drift-check-2026-12-04-r2.md`. Most are version and wording updates.

Any agent session started before the CLAUDE.md merge commit (`43fb5a4`) still has the old rules loaded, so start fresh sessions for the build.


---

## 19. Export the transcript

**🧑 Product owner** · <sub>2026-12-04 09:18 UTC</sub>

> please export the transcript of our conversation. Add it to a folder called bootstrap in the repo.

**🤖 Claude** · <sub>2026-12-04 09:18 UTC</sub>

<details><summary>1 action</summary>

- Exported this session's transcript

</details>

