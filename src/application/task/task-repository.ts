import type { Task } from "@/domain/task/task";

/**
 * Persistence port for tasks. The only contract the core has with storage.
 *
 * Rules for every implementation (in-memory, Postgres, remote API, ...):
 * - All reads are scoped by `ownerId`; never leak another owner's tasks.
 * - Returned objects are copies; mutating them must not change stored state.
 * - Methods are async even when the backing store is not, so swapping to real
 *   I/O never changes a call site.
 */
export interface TaskRepository {
  save(task: Task): Promise<void>;
  findById(ownerId: string, id: string): Promise<Task | null>;
  /** Newest first. */
  listByOwner(ownerId: string): Promise<Task[]>;
}
