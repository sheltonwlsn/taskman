import "server-only";
import { connection } from "next/server";
import { getContainer } from "@/composition/container";
import { getRequestContext } from "../shared/request-context";
import { toTaskView, type TaskView } from "../task/task-view";
import { toTagView, type TagView } from "./tag-view";

/**
 * Read path for Server Components (TECH-SPEC §14.6). `connection()` keeps the
 * in-memory read out of the build-time prerender, as in `task/queries.ts`.
 * Callers must render these inside <Suspense>.
 */

/** FR-06: every tag, in creation order. */
export async function getTagViews(): Promise<TagView[]> {
  await connection();
  const ctx = await getRequestContext();
  const tags = await getContainer().listTags(ctx);
  return tags.map(toTagView);
}

/**
 * FR-08: the tag's tasks, PENDING first (D-16), in the use case's order. `tagId`
 * is passed on as given: an unknown id rejects with NotFoundError (OQ-08), a
 * blank or repeated one with ValidationError.
 */
export async function getTaskViewsByTag(tagId: unknown): Promise<TaskView[]> {
  await connection();
  const ctx = await getRequestContext();
  const tasks = await getContainer().listTasksByTag(ctx, { tagId });
  return tasks.map(toTaskView);
}
