import { ValidationError } from "../shared/errors";

/**
 * Task model — docs/product/BRIEF.md "Task model". Exactly four attributes;
 * the title is the identity. Do not add fields without a requirement.
 */

/**
 * The allowed priorities. Declaration order is for display only: sort by
 * severity with PRIORITY_RANK / compareBySeverity in ordering.ts (TD-01,
 * NFR-04), never by index here and never alphabetically.
 */
export const PRIORITIES = ["HIGH", "MEDIUM", "LOW"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TASK_STATUSES = ["PENDING", "COMPLETE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface Task {
  /** Unique; the task's identifier (compare via toTaskKey). */
  readonly title: string;
  readonly priority: Priority;
  /** Absolute point in time, or null when the task has no due date. */
  readonly dueDate: Date | null;
  readonly status: TaskStatus;
}

export interface NewTaskProps {
  title: string;
  priority: Priority;
  dueDate?: Date | null;
}

/** Factory enforcing the Task invariants. New tasks start PENDING (D-07). */
export function createTask(props: NewTaskProps): Task {
  const dueDate = props.dueDate ?? null;
  if (dueDate !== null && Number.isNaN(dueDate.getTime())) {
    throw new ValidationError("Due date is not a valid date.", {
      dueDate: ["Due date is not a valid date."],
    });
  }

  return {
    title: normalizeTitle(props.title),
    priority: props.priority,
    dueDate: dueDate === null ? null : new Date(dueDate.getTime()),
    status: "PENDING",
  };
}

/**
 * The identity used for uniqueness and lookup. Every comparison of titles
 * MUST go through this function.
 *
 * PROVISIONAL (D-01 / OQ-01): case-insensitive after trimming. The engineering
 * decision on normalisation (e.g. kebab-case keys, Unicode rules) changes only
 * this function.
 */
export function toTaskKey(title: string): string {
  return title.trim().toLowerCase();
}

function normalizeTitle(raw: string): string {
  const title = raw.trim();
  if (title.length === 0) {
    throw new ValidationError("Task title is required.", {
      title: ["Title is required."],
    });
  }
  // No maximum length for now — see OQ-04.
  return title;
}
