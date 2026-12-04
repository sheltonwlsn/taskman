import type { TaskView } from "../task-view";
import { LocalTime } from "./local-time";

/** A task as listed; `pending` marks an optimistic row the server hasn't confirmed yet. */
export type DisplayTask = TaskView & { pending?: boolean };

export function TaskRow({ task }: { task: DisplayTask }) {
  return (
    <li
      aria-busy={task.pending || undefined}
      className={`flex items-baseline justify-between gap-4 py-3 ${task.pending ? "opacity-50" : ""}`}
    >
      <span>{task.title}</span>
      <span className="flex shrink-0 gap-3 text-sm text-neutral-500">
        <span>{task.priority}</span>
        <span>{task.dueDate ? <LocalTime dateTime={task.dueDate} /> : "No due date"}</span>
        <span>{task.status}</span>
      </span>
    </li>
  );
}
