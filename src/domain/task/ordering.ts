import { toTaskKey, type Priority, type Task, type TaskStatus } from "./task";

/**
 * Pure ordering rules (TECH-SPEC §3.1). Every sort and the "overdue" rule go
 * through these functions; nothing here reads the clock (NFR-01).
 * Comparators follow Array.prototype.sort: negative puts `a` first.
 */

/** Severity rank, most severe first (TD-01, NFR-04). Never sort alphabetically or by index in PRIORITIES. */
export const PRIORITY_RANK: Readonly<Record<Priority, number>> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

/** HIGH, then MEDIUM, then LOW (NFR-04). */
export function compareBySeverity(a: Pick<Task, "priority">, b: Pick<Task, "priority">): number {
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
}

/** Earliest due date first; tasks with no due date last (D-04). */
export function compareByDueDateNullsLast(
  a: Pick<Task, "dueDate">,
  b: Pick<Task, "dueDate">,
): number {
  if (a.dueDate === null || b.dueDate === null) {
    return (a.dueDate === null ? 1 : 0) - (b.dueDate === null ? 1 : 0);
  }
  return a.dueDate.getTime() - b.dueDate.getTime();
}

/**
 * Deterministic title tie-break (D-04, D-10): UTF-16 code-unit comparison of
 * toTaskKey, never localeCompare (TD-02). Follows toTaskKey, so it changes
 * with OQ-01.
 */
export function compareByTitleKey(a: Pick<Task, "title">, b: Pick<Task, "title">): number {
  const keyA = toTaskKey(a.title);
  const keyB = toTaskKey(b.title);
  return keyA < keyB ? -1 : keyA > keyB ? 1 : 0;
}

/** Status rank, PENDING first (D-16). Explicit, like PRIORITY_RANK; never by index in TASK_STATUSES. */
export const STATUS_RANK: Readonly<Record<TaskStatus, number>> = {
  PENDING: 0,
  COMPLETE: 1,
};

/** PENDING before COMPLETE (FR-08, D-16). Equal statuses tie, so later comparators decide. */
export function compareByStatusPendingFirst(a: Pick<Task, "status">, b: Pick<Task, "status">): number {
  return STATUS_RANK[a.status] - STATUS_RANK[b.status];
}

/** PENDING, has a due date, and the due date is strictly before `now` (FR-04, D-03). */
export function isOverdue(task: Pick<Task, "status" | "dueDate">, now: Date): boolean {
  return task.status === "PENDING" && task.dueDate !== null && task.dueDate.getTime() < now.getTime();
}
