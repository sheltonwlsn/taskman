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

/**
 * FR-03: the PENDING tasks of one priority, in D-04 order. `priority` is passed
 * to the use case as given; an invalid value rejects with its ValidationError
 * (D-05). Callers must render this inside <Suspense>.
 */
export async function getTaskViewsByPriority(priority: unknown): Promise<TaskView[]> {
  await connection();
  const ctx = await getRequestContext();
  const tasks = await getContainer().listTasksByPriority(ctx, { priority });
  return tasks.map(toTaskView);
}

/** FR-04: the overdue tasks, decided on the server by the injected clock (§3.4). Render inside <Suspense>. */
export async function getOverdueTaskViews(): Promise<TaskView[]> {
  await connection();
  const ctx = await getRequestContext();
  const tasks = await getContainer().getOverdueTasks(ctx);
  return tasks.map(toTaskView);
}
