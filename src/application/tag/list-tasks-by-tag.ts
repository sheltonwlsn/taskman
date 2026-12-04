import { z } from "zod";
import {
  compareByDueDateNullsLast,
  compareByStatusPendingFirst,
  compareByTitleKey,
} from "@/domain/task/ordering";
import { toTaskKey, type Task } from "@/domain/task/task";
import type { RequestContext } from "../shared/request-context";
import { parseInput } from "../shared/parse-input";
import type { TaskRepository } from "../task/task-repository";
import type { TagRepository } from "./tag-repository";

/**
 * Shape of the input (FR-08). The tag id is opaque and passed on unchanged.
 * Strict: unknown fields are rejected (NFR-02).
 */
export const listTasksByTagInput = z.strictObject({
  tagId: z
    .string({ error: "Tag id is required." })
    .refine((value) => value.trim().length > 0, { message: "Tag id is required." }),
});
export type ListTasksByTagInput = z.input<typeof listTasksByTagInput>;

export interface ListTasksByTagDeps {
  tags: TagRepository;
  tasks: TaskRepository;
}

/**
 * FR-08: every task carrying the tag, of any status. PENDING first, then
 * COMPLETE (D-16); within each group, due date earliest first, no due date
 * last, then title (OQ-07, provisional: the D-04 comparators). An unknown tag is
 * a NotFoundError (OQ-08, provisional). Returns a new array of copies (NFR-03).
 */
export function makeListTasksByTag({ tags, tasks }: ListTasksByTagDeps) {
  return async function listTasksByTagUseCase(_ctx: RequestContext, input: unknown): Promise<Task[]> {
    const { tagId } = parseInput(listTasksByTagInput, input);

    const linked = new Set((await tags.listLinkedTitles(tagId)).map(toTaskKey));
    return (await tasks.list())
      .filter((task) => linked.has(toTaskKey(task.title)))
      .sort(
        (a, b) =>
          compareByStatusPendingFirst(a, b) || compareByDueDateNullsLast(a, b) || compareByTitleKey(a, b),
      );
  };
}

export type ListTasksByTag = ReturnType<typeof makeListTasksByTag>;
