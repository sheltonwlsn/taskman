import "server-only";
import { connection } from "next/server";
import { getContainer } from "@/composition/container";
import { getRequestContext } from "../shared/request-context";
import { toTaskView, type TaskView } from "./task-view";

/**
 * Read path for Server Components.
 *
 * `connection()` is required: with `cacheComponents` enabled, a synchronous
 * in-memory read would otherwise complete during `next build` and be frozen
 * into a static page. Callers must render this inside <Suspense>.
 */
export async function getTaskViews(): Promise<TaskView[]> {
  await connection();
  const ctx = await getRequestContext();
  const tasks = await getContainer().listTasks(ctx);
  return tasks.map(toTaskView);
}
