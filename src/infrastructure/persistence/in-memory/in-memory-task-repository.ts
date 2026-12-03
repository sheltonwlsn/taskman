import type { TaskRepository } from "@/application/task/task-repository";
import { ConflictError } from "@/domain/shared/errors";
import { toTaskKey, type Task } from "@/domain/task/task";

/**
 * Process-local TaskRepository. State is lost on restart and is NOT shared
 * between server instances — fine for the demo, replace before running >1 replica.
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
}
