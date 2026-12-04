"use client";

import type { TaskView } from "../task-view";
import { usePendingTasks } from "./create-task-form";
import { TaskRow } from "./task-row";

/**
 * Renders the tasks a view's use case returned, in that order. It never filters
 * or sorts. Optimistic rows from the create form are appended only when the
 * current view enables them (§9.2: `view=all`).
 */
export function TaskList({ tasks }: { tasks: TaskView[] }) {
  const pending = usePendingTasks();
  const rows = pending.length ? [...tasks, ...pending] : tasks;

  if (rows.length === 0) {
    return <p className="text-neutral-500">No tasks yet.</p>;
  }
  return (
    <ul aria-label="Tasks" className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800">
      {rows.map((task) => (
        <TaskRow key={task.title} task={task} />
      ))}
    </ul>
  );
}
