import type { Task } from "@/domain/task/task";
import type { RequestContext } from "../shared/request-context";
import type { TaskRepository } from "./task-repository";

/**
 * Lists every task, in insertion order. Supports the thin UI entry point
 * (BRIEF "Entry points") and is not itself a product requirement; FR-03 and
 * FR-04 are separate use cases.
 */
export interface ListTasksDeps {
  tasks: TaskRepository;
}

export function makeListTasks({ tasks }: ListTasksDeps) {
  return async function listTasksUseCase(_ctx: RequestContext): Promise<Task[]> {
    return tasks.list();
  };
}

export type ListTasks = ReturnType<typeof makeListTasks>;
