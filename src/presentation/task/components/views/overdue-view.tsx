import { getOverdueTaskViews } from "../../queries";
import { TaskList } from "../task-list";
import type { TaskViewEntry } from "../views";

/**
 * `view=overdue` (FR-04, TD-09): the overdue tasks in the order `getOverdueTasks`
 * returns. The server's clock decides what is overdue, never the browser's (§3.4).
 */
async function OverdueTasksView() {
  const tasks = await getOverdueTaskViews();
  return <TaskList tasks={tasks} />;
}

export const overdueView: TaskViewEntry = {
  id: "overdue",
  label: "Overdue",
  // §9.2: a new task may not be overdue, so the server's refresh places it, or leaves it out.
  optimisticCreate: false,
  Component: OverdueTasksView,
};
