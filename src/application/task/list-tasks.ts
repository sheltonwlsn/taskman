import type { Task } from "@/domain/task/task";
import type { RequestContext } from "../shared/request-context";
import type { TaskRepository } from "./task-repository";

export interface ListTasksDeps {
  tasks: TaskRepository;
}

export function makeListTasks({ tasks }: ListTasksDeps) {
  return async function listTasksUseCase(ctx: RequestContext): Promise<Task[]> {
    return tasks.listByOwner(ctx.actor.id);
  };
}

export type ListTasks = ReturnType<typeof makeListTasks>;
