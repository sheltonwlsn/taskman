import type { Task } from "@/domain/task/task";

/**
 * Persistence port for tasks. The only contract the core has with storage.
 * Behaviour is pinned by infrastructure/persistence/task-repository.contract.ts.
 *
 * Rules for every implementation (in-memory, Postgres, remote API, ...):
 * - Identity is `toTaskKey(task.title)` from the domain; never compare raw titles.
 * - `insert` is atomic: if the key exists it rejects with ConflictError and the
 *   stored task is unchanged (FR-01, NFR-02). A database adapter maps its
 *   unique-constraint violation to ConflictError.
 * - Returned objects are copies; mutating them never changes stored state (NFR-03).
 * - Methods are async even when the store is not, so swapping to real I/O
 *   never changes a call site.
 *
 * - `update` is atomic per task (TD-03 B): if `change` throws, its error
 *   propagates and nothing is written. A database adapter runs it in a
 *   transaction (`SELECT … FOR UPDATE`).
 *
 * Grow this port only when a use case needs it.
 */
export interface TaskRepository {
  insert(task: Task): Promise<void>;
  /** All tasks in insertion order. Use cases apply requirement-specific ordering. */
  list(): Promise<Task[]>;
  /**
   * Finds the task by `toTaskKey(title)`, applies `change` to a copy, stores
   * the result in the task's place and returns a copy of it (FR-02).
   * - Rejects with NotFoundError if no task has that key; `change` isn't called.
   * - If `change` throws, nothing is written and the error propagates.
   * - If `change` alters the task's identity (`toTaskKey` of the title), it
   *   rejects with a plain Error, a programming error, and nothing is written.
   *   Renaming is out of scope.
   */
  update(title: string, change: (current: Task) => Task): Promise<Task>;
}
