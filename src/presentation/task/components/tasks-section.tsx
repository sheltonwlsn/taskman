import { getTaskViews } from "../queries";
import { TasksPanel } from "./tasks-panel";

/** Server Component: loads data, hands plain view models to the client. Wrap in <Suspense>. */
export async function TasksSection() {
  const tasks = await getTaskViews();
  return <TasksPanel tasks={tasks} />;
}

export function TasksSectionFallback() {
  return <p className="text-neutral-500">Loading tasks…</p>;
}
