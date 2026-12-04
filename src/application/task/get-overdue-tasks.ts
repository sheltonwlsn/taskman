import {
  compareByDueDateNullsLast,
  compareBySeverity,
  compareByTitleKey,
  isOverdue,
} from "@/domain/task/ordering";
import type { Task } from "@/domain/task/task";
import type { Clock } from "../shared/ports";
import type { RequestContext } from "../shared/request-context";
import type { TaskRepository } from "./task-repository";

/**
 * FR-04: the PENDING tasks whose due date is strictly before now (D-03), most
 * severe first (NFR-04), then earliest due date, then title A to Z (D-10,
 * provisional per OQ-03). Filtering and sorting run here over `list()` (TD-04 A),
 * using only the rules in `domain/task/ordering.ts`.
 */
export interface GetOverdueTasksDeps {
  tasks: TaskRepository;
  clock: Clock;
}

export function makeGetOverdueTasks({ tasks, clock }: GetOverdueTasksDeps) {
  return async function getOverdueTasksUseCase(_ctx: RequestContext): Promise<Task[]> {
    // NFR-01: read the injected clock once, so every comparison uses one instant.
    const now = clock.now();
    // `list()` returns copies and `filter` a new array, so nothing stored leaks (NFR-03).
    return (await tasks.list())
      .filter((task) => isOverdue(task, now))
      .sort((a, b) => compareBySeverity(a, b) || compareByDueDateNullsLast(a, b) || compareByTitleKey(a, b));
  };
}

export type GetOverdueTasks = ReturnType<typeof makeGetOverdueTasks>;
