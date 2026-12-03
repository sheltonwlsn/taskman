import type { TaskRepository } from "@/application/task/task-repository";
import type { Task } from "@/domain/task/task";

/**
 * Process-local TaskRepository. State is lost on restart and is NOT shared
 * between server instances — fine for the demo, replace before running >1 replica.
 */
export class InMemoryTaskRepository implements TaskRepository {
  // Map keeps insertion order, used as a tie-breaker for equal timestamps.
  private readonly rows = new Map<string, Task>();

  async save(task: Task): Promise<void> {
    this.rows.set(task.id, structuredClone(task));
  }

  async findById(ownerId: string, id: string): Promise<Task | null> {
    const row = this.rows.get(id);
    return row && row.ownerId === ownerId ? structuredClone(row) : null;
  }

  async listByOwner(ownerId: string): Promise<Task[]> {
    return [...this.rows.values()]
      .map((task, insertedAt) => ({ task, insertedAt }))
      .filter(({ task }) => task.ownerId === ownerId)
      .sort(
        (a, b) =>
          b.task.createdAt.getTime() - a.task.createdAt.getTime() ||
          b.insertedAt - a.insertedAt,
      )
      .map(({ task }) => structuredClone(task));
  }
}
