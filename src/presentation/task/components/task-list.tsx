"use client";

import type { TaskView } from "../task-view";
import { usePendingTasks } from "./create-task-form";
import { TaskRow } from "./task-row";

/**
 * Renders the tasks a view's use case returned, in that order. It never filters
 * or sorts. Optimistic rows from the create form are appended only when the
 * current view enables them (§9.2: `view=all`).
 *
 * Empty state (drift r4 #2): the list is shared by filtered views, so its copy
 * is neutral; an empty overdue or tag view must not claim the store is empty.
 * The (empty) "Tasks" list is still rendered whenever a view shows a result, so
 * "no list" stays distinguishable from "an empty result" (TD-09 forgiving rules).
 */
export function TaskList({ tasks }: { tasks: TaskView[] }) {
  const pending = usePendingTasks();
  const rows = pending.length ? [...tasks, ...pending] : tasks;

  return (
    <>
      <ul aria-label="Tasks" className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800">
        {rows.map((task) => (
          <TaskRow key={task.title} task={task} />
        ))}
      </ul>
      {rows.length === 0 && <p className="text-neutral-500">No tasks to show.</p>}
    </>
  );
}
