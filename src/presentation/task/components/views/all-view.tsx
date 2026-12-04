import { getTaskViews } from "../../queries";
import { TaskList } from "../task-list";
import type { TaskViewEntry } from "../views";

/** `view=all` (the default): every task, as `listTasks` returns them. */
async function AllTasksView() {
  const tasks = await getTaskViews();
  return <TaskList tasks={tasks} />;
}

export const allView: TaskViewEntry = {
  id: "all",
  label: "All tasks",
  optimisticCreate: true,
  Component: AllTasksView,
};
