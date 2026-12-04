import type { Clock, IdGenerator } from "@/application/shared/ports";
import type { TagRepository } from "@/application/tag/tag-repository";
import { makeCreateTask } from "@/application/task/create-task";
import { makeListTasks } from "@/application/task/list-tasks";
import { makeListTasksByPriority } from "@/application/task/list-tasks-by-priority";
import { makeCompleteTask } from "@/application/task/complete-task";
import type { TaskRepository } from "@/application/task/task-repository";
import { InMemoryTagRepository } from "@/infrastructure/persistence/in-memory/in-memory-tag-repository";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";
import { randomIdGenerator } from "@/infrastructure/system/random-id-generator";
import { systemClock } from "@/infrastructure/system/system-clock";
import { makeGetOverdueTasks } from "@/application/task/get-overdue-tasks";
import { makeCreateTag } from "@/application/tag/create-tag";
import { makeListTags } from "@/application/tag/list-tags";
import { makeTagTask } from "@/application/tag/tag-task";
import { makeListTasksByTag } from "@/application/tag/list-tasks-by-tag";

/**
 * Composition root: the ONLY place that knows which adapter backs which port.
 * Swapping storage (e.g. Postgres) means changing `buildRepositories` and
 * nothing else. A future standalone backend gets its own composition root and
 * reuses domain + application unchanged.
 *
 * Time comes only from the injected Clock (NFR-01) and ids only from the
 * injected IdGenerator (TD-14): the app wires `systemClock` and
 * `randomIdGenerator` in `getContainer()`, and wired-use-case tests (TD-10) call
 * `buildContainer({ tasks, clock, tags, ids })` with the in-memory repositories,
 * a fixed clock and a fixed id sequence.
 */

interface Repositories {
  tasks: TaskRepository;
  tags: TagRepository;
}

export interface ContainerDeps extends Repositories {
  clock: Clock;
  ids: IdGenerator;
}

/**
 * Fills in any repository the store lacks, in place, and returns it complete.
 * A store created before a repository existed (a `pnpm dev` session started
 * before tags, then hot-reloaded) gains the new member and keeps its data
 * (TECH-SPEC §14.7).
 */
function buildRepositories(store: Partial<Repositories>): Repositories {
  const tasks = (store.tasks ??= new InMemoryTaskRepository());
  const tags = (store.tags ??= new InMemoryTagRepository());
  return { tasks, tags };
}

/** Wires use cases to the given adapters. Each use case takes the deps it needs. */
export function buildContainer(deps: ContainerDeps) {
  return {
    createTask: makeCreateTask(deps),
    listTasks: makeListTasks(deps),
    listTasksByPriority: makeListTasksByPriority(deps),
    completeTask: makeCompleteTask(deps),
    getOverdueTasks: makeGetOverdueTasks(deps),
    createTag: makeCreateTag(deps),
    listTags: makeListTags(deps),
    tagTask: makeTagTask(deps),
    listTasksByTag: makeListTasksByTag(deps),
  };
}

export type Container = ReturnType<typeof buildContainer>;

// Only the in-memory STATE is process-wide (globalThis), so pages, route
// handlers and server actions — which Next.js bundles separately — all see the
// same tasks, and dev hot reloads don't wipe data. Use cases are rebuilt per
// bundle so code edits take effect and each bundle uses its own module copies.
// With a real database this shrinks to a shared connection pool.
const processWide = globalThis as unknown as { __taskManagerRepos?: Partial<Repositories> };

let container: Container | undefined;

export function getContainer(): Container {
  return (container ??= buildContainer({
    ...buildRepositories((processWide.__taskManagerRepos ??= {})),
    clock: systemClock,
    ids: randomIdGenerator,
  }));
}
