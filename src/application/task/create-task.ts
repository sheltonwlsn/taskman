import { z } from "zod";
import { PRIORITIES, createTask, type Task } from "@/domain/task/task";
import type { RequestContext } from "../shared/request-context";
import { parseInput } from "../shared/parse-input";
import type { TaskRepository } from "./task-repository";

/**
 * Shape of the input (FR-01). Business rules (title trimming, identity) live in
 * the domain; uniqueness is enforced atomically by the repository.
 * Strict: unknown fields are rejected, not silently dropped (NFR-02).
 */
export const createTaskInput = z.strictObject({
  title: z.string({ error: "Title is required." }),
  // D-05: exact uppercase values only.
  priority: z.enum(PRIORITIES, { error: "Priority must be one of HIGH, MEDIUM, LOW." }),
  // D-06: ISO 8601 with an explicit offset ("Z" or "+01:00"); date-only is rejected.
  dueDate: z.iso
    .datetime({
      offset: true,
      error: "Due date must be an ISO 8601 date-time with a timezone, e.g. 2026-12-03T17:00:00Z.",
    })
    .nullish()
    .transform((value) => (value ? new Date(value) : null)),
});
export type CreateTaskInput = z.input<typeof createTaskInput>;

export interface CreateTaskDeps {
  tasks: TaskRepository;
}

export function makeCreateTask({ tasks }: CreateTaskDeps) {
  return async function createTaskUseCase(
    _ctx: RequestContext,
    input: unknown,
  ): Promise<Task> {
    const { title, priority, dueDate } = parseInput(createTaskInput, input);
    const task = createTask({ title, priority, dueDate });

    await tasks.insert(task); // rejects with ConflictError on duplicate title
    return task;
  };
}

export type CreateTask = ReturnType<typeof makeCreateTask>;
