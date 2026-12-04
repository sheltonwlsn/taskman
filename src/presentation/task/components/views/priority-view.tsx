import Link from "next/link";
import { isValidationError } from "@/domain/shared/errors";
import { PRIORITIES } from "@/domain/task/task";
import { toErrorPayload } from "../../../shared/errors";
import { getTaskViewsByPriority } from "../../queries";
import type { TaskView } from "../../task-view";
import { TaskList } from "../task-list";
import type { TaskViewEntry, ViewSearchParams } from "../views";

/**
 * `view=priority&priority=…` (FR-03, TD-09 A): a priority selector and the list
 * `listTasksByPriority` returns. The use case validates the value; this view
 * only shows its D-05 message. §9.1: a missing priority shows the selector
 * alone; an invalid one shows the selector, no list and the message.
 */
async function PriorityView({ searchParams }: { searchParams: ViewSearchParams }) {
  const selected = searchParams.priority;

  let tasks: TaskView[] | null = null;
  let message: string | undefined;
  if (selected !== undefined) {
    try {
      tasks = await getTaskViewsByPriority(selected);
    } catch (error) {
      if (!isValidationError(error)) throw error;
      const payload = toErrorPayload(error);
      message = payload.fieldErrors?.priority?.[0] ?? payload.message;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Priorities" className="flex gap-3 text-sm">
        {PRIORITIES.map((priority) => (
          <Link
            key={priority}
            href={`/?view=priority&priority=${priority}`}
            aria-current={priority === selected ? "page" : undefined}
            className="rounded-md border border-neutral-300 px-3 py-1 text-neutral-500 hover:text-neutral-900 aria-[current=page]:border-neutral-900 aria-[current=page]:font-medium aria-[current=page]:text-neutral-900 dark:border-neutral-700 dark:hover:text-neutral-100 dark:aria-[current=page]:border-neutral-100 dark:aria-[current=page]:text-neutral-100"
          >
            {priority}
          </Link>
        ))}
      </nav>
      {message && <p className="text-sm text-red-600">{message}</p>}
      {tasks && <TaskList tasks={tasks} />}
    </div>
  );
}

export const priorityView: TaskViewEntry = {
  id: "priority",
  label: "By priority",
  optimisticCreate: false,
  Component: PriorityView,
};
