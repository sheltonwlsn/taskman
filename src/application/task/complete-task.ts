import { z } from "zod";
import { completeTask } from "@/domain/task/lifecycle";
import type { Task } from "@/domain/task/task";
import type { RequestContext } from "../shared/request-context";
import { parseInput } from "../shared/parse-input";
import type { TaskRepository } from "./task-repository";

/**
 * Shape of the input (FR-02). The title is looked up by task identity
 * (`toTaskKey`, D-01) in the repository. Strict: unknown fields are rejected
 * (NFR-02).
 */
export const completeTaskInput = z.strictObject({
  title: z
    .string({ error: "Title is required." })
    .refine((title) => title.trim().length > 0, { error: "Title is required." }),
});
export type CompleteTaskInput = z.input<typeof completeTaskInput>;

export interface CompleteTaskDeps {
  tasks: TaskRepository;
}

/**
 * FR-02: the task's status becomes COMPLETE. An unknown title is a
 * NotFoundError and an already COMPLETE task a ConflictError (D-02); either
 * way nothing changes, because the update is atomic (TD-03 B).
 */
export function makeCompleteTask({ tasks }: CompleteTaskDeps) {
  return async function completeTaskUseCase(
    _ctx: RequestContext,
    input: unknown,
  ): Promise<Task> {
    const { title } = parseInput(completeTaskInput, input);
    return tasks.update(title, completeTask);
  };
}

export type CompleteTask = ReturnType<typeof makeCompleteTask>;
