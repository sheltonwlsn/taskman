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
 * Grow this port only when a use case needs it (e.g. FR-02 adds one atomic `update(title, change)`, TECH-SPEC TD-03).
 */
export interface TaskRepository {
  insert(task: Task): Promise<void>;
  /** All tasks in insertion order. Use cases apply requirement-specific ordering. */
  list(): Promise<Task[]>;
}
