import type { Clock } from "@/application/shared/ports";
import { makeCreateTask } from "@/application/task/create-task";
import { makeListTasks } from "@/application/task/list-tasks";
import type { TaskRepository } from "@/application/task/task-repository";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";
import { systemClock } from "@/infrastructure/system/system-clock";

/**
 * Composition root: the ONLY place that knows which adapter backs which port.
 * Swapping storage (e.g. Postgres) means changing `buildRepositories` and
 * nothing else. A future standalone backend gets its own composition root and
 * reuses domain + application unchanged.
 *
 * Time comes only from the injected Clock (NFR-01): the app wires `systemClock`
 * in `getContainer()`, and wired-use-case tests (TD-10) call
 * `buildContainer({ tasks, clock })` with the in-memory repository and a fixed clock.
 */

interface Repositories {
  tasks: TaskRepository;
}

export interface ContainerDeps extends Repositories {
  clock: Clock;
}

function buildRepositories(): Repositories {
  return { tasks: new InMemoryTaskRepository() };
}

/** Wires use cases to the given adapters. Each use case takes the deps it needs. */
export function buildContainer(deps: ContainerDeps) {
  return {
    createTask: makeCreateTask(deps),
    listTasks: makeListTasks(deps),
  };
}

export type Container = ReturnType<typeof buildContainer>;

// Only the in-memory STATE is process-wide (globalThis), so pages, route
// handlers and server actions — which Next.js bundles separately — all see the
// same tasks, and dev hot reloads don't wipe data. Use cases are rebuilt per
// bundle so code edits take effect and each bundle uses its own module copies.
// With a real database this shrinks to a shared connection pool.
const processWide = globalThis as unknown as { __taskManagerRepos?: Repositories };

let container: Container | undefined;

export function getContainer(): Container {
  return (container ??= buildContainer({
    ...(processWide.__taskManagerRepos ??= buildRepositories()),
    clock: systemClock,
  }));
}
