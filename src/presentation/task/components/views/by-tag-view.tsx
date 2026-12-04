import Link from "next/link";
import { isNotFoundError, isValidationError } from "@/domain/shared/errors";
import { toErrorPayload } from "../../../shared/errors";
import { getTagViews, getTaskViewsByTag } from "../../../tag/queries";
import type { TaskView } from "../../task-view";
import { TaskList } from "../task-list";
import type { TaskViewEntry, ViewSearchParams } from "../views";

/**
 * `view=tag&tag={id}` (FR-08, TD-17 A, TD-09): a tag picker and the tasks
 * `listTasksByTag` returns, PENDING first (D-16), in that order. §9.1/§14.6
 * forgiving rules: no `tag` shows the picker alone, with no message; an
 * unknown (or blank, or repeated) `tag` shows the picker, no list and the
 * use case's message.
 */
async function ByTagView({ searchParams }: { searchParams: ViewSearchParams }) {
  const selected = searchParams.tag;
  const tags = await getTagViews();

  let tasks: TaskView[] | null = null;
  let message: string | undefined;
  if (selected !== undefined) {
    try {
      tasks = await getTaskViewsByTag(selected);
    } catch (error) {
      if (!isNotFoundError(error) && !isValidationError(error)) throw error;
      const payload = toErrorPayload(error);
      message = payload.fieldErrors?.tagId?.[0] ?? payload.message;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Choose a tag" className="flex flex-wrap gap-3 text-sm">
        {tags.map((tag) => (
          <Link
            key={tag.id}
            href={`/?view=tag&tag=${encodeURIComponent(tag.id)}`}
            aria-current={tag.id === selected ? "page" : undefined}
            className="max-w-full truncate rounded-md border border-neutral-300 px-3 py-1 text-neutral-500 hover:text-neutral-900 aria-[current=page]:border-neutral-900 aria-[current=page]:font-medium aria-[current=page]:text-neutral-900 dark:border-neutral-700 dark:hover:text-neutral-100 dark:aria-[current=page]:border-neutral-100 dark:aria-[current=page]:text-neutral-100"
          >
            {tag.name}
          </Link>
        ))}
      </nav>
      {message && <p className="text-sm text-red-600">{message}</p>}
      {tasks && <TaskList tasks={tasks} />}
    </div>
  );
}

export const byTagView: TaskViewEntry = {
  id: "tag",
  label: "By tag",
  // §14.6: a new task has no tags yet, so it never belongs in a tag view.
  optimisticCreate: false,
  Component: ByTagView,
};
