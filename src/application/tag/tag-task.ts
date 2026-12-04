import { z } from "zod";
import { NotFoundError } from "@/domain/shared/errors";
import { toTaskKey, type Task } from "@/domain/task/task";
import type { RequestContext } from "../shared/request-context";
import { parseInput } from "../shared/parse-input";
import type { TaskRepository } from "../task/task-repository";
import type { TagRepository } from "./tag-repository";

const nonBlank = (message: string) =>
  z.string({ error: message }).refine((value) => value.trim().length > 0, { message });

/**
 * Shape of the input (FR-07). Both values must be non-blank once trimmed: a
 * blank title is a validation error, never a failed lookup. Values are passed on
 * unchanged: the tag id is opaque, and the title is matched through toTaskKey.
 * Strict: unknown fields are rejected (NFR-02).
 */
export const tagTaskInput = z.strictObject({
  tagId: nonBlank("Tag id is required."),
  title: nonBlank("Title is required."),
});
export type TagTaskInput = z.input<typeof tagTaskInput>;

export interface TagTaskDeps {
  tags: TagRepository;
  tasks: TaskRepository;
}

/**
 * FR-07: links a tag to an existing task of any status (D-14) and returns the
 * task. The task is found by identity (D-01) and linked by its title as stored.
 *
 * The task check and the link write span two ports. That's safe because tasks
 * are never deleted or renamed (TECH-SPEC §14.4, R-8). The duplicate-link check
 * is atomic inside `link` (OQ-06: ConflictError, no change).
 */
export function makeTagTask({ tags, tasks }: TagTaskDeps) {
  return async function tagTaskUseCase(_ctx: RequestContext, input: unknown): Promise<Task> {
    const { tagId, title } = parseInput(tagTaskInput, input);

    if ((await tags.findById(tagId)) === null) {
      throw new NotFoundError(`No tag with id "${tagId}".`);
    }

    const key = toTaskKey(title);
    const task = (await tasks.list()).find((candidate) => toTaskKey(candidate.title) === key);
    if (!task) {
      throw new NotFoundError(`No task titled "${title.trim()}".`);
    }

    await tags.link(tagId, task.title);
    return task;
  };
}

export type TagTask = ReturnType<typeof makeTagTask>;
