import { ConflictError } from "../shared/errors";
import type { Task } from "./task";

/**
 * Status transitions of a task. Pure: no I/O, no clock.
 *
 * FR-02 / D-02: PENDING becomes COMPLETE; completing a COMPLETE task is a
 * conflict. There is no way back (reopening is out of scope).
 */
export function completeTask(task: Task): Task {
  if (task.status === "COMPLETE") {
    throw new ConflictError(`The task "${task.title}" is already complete.`);
  }
  return {
    ...task,
    // NFR-03: the new task shares no mutable Date with its input.
    dueDate: task.dueDate === null ? null : new Date(task.dueDate.getTime()),
    status: "COMPLETE",
  };
}
