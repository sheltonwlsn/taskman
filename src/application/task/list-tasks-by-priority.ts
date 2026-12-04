import { z } from "zod";
import { compareByDueDateNullsLast, compareByTitleKey } from "@/domain/task/ordering";
import { PRIORITIES, type Task } from "@/domain/task/task";
import type { RequestContext } from "../shared/request-context";
import { parseInput } from "../shared/parse-input";
import type { TaskRepository } from "./task-repository";

/**
 * Shape of the input (FR-03). D-05: exact uppercase values only; the message
 * lists the allowed values. Strict: unknown fields are rejected (NFR-02).
 */
export const listTasksByPriorityInput = z.strictObject({
  priority: z.enum(PRIORITIES, { error: "Priority must be one of HIGH, MEDIUM, LOW." }),
});
export type ListTasksByPriorityInput = z.input<typeof listTasksByPriorityInput>;

export interface ListTasksByPriorityDeps {
  tasks: TaskRepository;
}

/**
 * FR-03: the PENDING tasks of one priority, due date earliest first, no due
 * date last, then title (D-04, TD-02). Filters and sorts here over `list()`
 * (TD-04 A), with the domain comparators. Returns a new array of copies (NFR-03).
 */
export function makeListTasksByPriority({ tasks }: ListTasksByPriorityDeps) {
  return async function listTasksByPriorityUseCase(
    _ctx: RequestContext,
    input: unknown,
  ): Promise<Task[]> {
    const { priority } = parseInput(listTasksByPriorityInput, input);
    const stored = await tasks.list();

    return stored
      .filter((task) => task.status === "PENDING" && task.priority === priority)
      .sort((a, b) => compareByDueDateNullsLast(a, b) || compareByTitleKey(a, b));
  };
}

export type ListTasksByPriority = ReturnType<typeof makeListTasksByPriority>;
