import { z } from "zod";
import { createTask, type Task } from "@/domain/task/task";
import type { Clock, IdGenerator } from "../shared/ports";
import type { RequestContext } from "../shared/request-context";
import { parseInput } from "../shared/parse-input";
import type { TaskRepository } from "./task-repository";

/** Shape of the input. Business rules (trim, length) live in the domain. */
export const createTaskInput = z.object({
  title: z.string({ error: "Title is required." }),
});
export type CreateTaskInput = z.input<typeof createTaskInput>;

export interface CreateTaskDeps {
  tasks: TaskRepository;
  clock: Clock;
  ids: IdGenerator;
}

export function makeCreateTask({ tasks, clock, ids }: CreateTaskDeps) {
  return async function createTaskUseCase(
    ctx: RequestContext,
    input: unknown,
  ): Promise<Task> {
    const { title } = parseInput(createTaskInput, input);

    const task = createTask({
      id: ids.next(),
      ownerId: ctx.actor.id,
      title,
      now: clock.now(),
    });

    await tasks.save(task);
    return task;
  };
}

export type CreateTask = ReturnType<typeof makeCreateTask>;
