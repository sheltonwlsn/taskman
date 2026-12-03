import { makeCreateTask } from "@/application/task/create-task";
import { makeListTasks } from "@/application/task/list-tasks";
import type { TaskRepository } from "@/application/task/task-repository";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";

/**
 * Composition root: the ONLY place that knows which adapter backs which port.
 * Swapping storage (e.g. Postgres) means changing `buildRepositories` and
 * nothing else. A future standalone backend gets its own composition root and
 * reuses domain + application unchanged.
 *
 * When a use case needs time (FR-04), inject `systemClock` from
 * @/infrastructure/system/system-clock here — never call Date.now() in the core.
 */

interface Repositories {
  tasks: TaskRepository;
}

function buildRepositories(): Repositories {
  return { tasks: new InMemoryTaskRepository() };
}

function buildContainer(repos: Repositories) {
  return {
    createTask: makeCreateTask(repos),
    listTasks: makeListTasks(repos),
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
  return (container ??= buildContainer((processWide.__taskManagerRepos ??= buildRepositories())));
}
