import type { TaskRepository } from "@/application/task/task-repository";
import { ConflictError, NotFoundError } from "@/domain/shared/errors";
import { toTaskKey, type Task } from "@/domain/task/task";

/**
 * Process-local TaskRepository. State is lost on restart and is NOT shared
 * between server instances — fine for the demo, replace before running >1 replica.
 *
 * Every write checks before it changes anything and has no `await` in between,
 * so a rejected write leaves state untouched (atomic).
 */
export class InMemoryTaskRepository implements TaskRepository {
  /** Keyed by toTaskKey(title). Map preserves insertion order. */
  private readonly rows = new Map<string, Task>();

  async insert(task: Task): Promise<void> {
    const key = toTaskKey(task.title);
    if (this.rows.has(key)) {
      throw new ConflictError(`A task titled "${task.title}" already exists.`);
    }
    this.rows.set(key, structuredClone(task));
  }

  async list(): Promise<Task[]> {
    return [...this.rows.values()].map((task) => structuredClone(task));
  }

  async update(title: string, change: (current: Task) => Task): Promise<Task> {
    const key = toTaskKey(title);
    const current = this.rows.get(key);
    if (!current) {
      throw new NotFoundError(`No task titled "${title.trim()}".`);
    }

    // `change` gets a copy, so a change that mutates its argument and then throws writes nothing.
    const next = structuredClone(change(structuredClone(current)));
    if (toTaskKey(next.title) !== key) {
      throw new Error(`update() must not change a task's identity ("${current.title}" to "${next.title}").`);
    }

    this.rows.set(key, next); // an existing key keeps its place in insertion order
    return structuredClone(next);
  }
}
