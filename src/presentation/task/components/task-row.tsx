"use client";

import { useId, useOptimistic, useState, useTransition } from "react";
import { completeTaskAction } from "../actions";
import type { TaskView } from "../task-view";
import { LocalTime } from "./local-time";

/** A task as listed; `pending` marks an optimistic row the server hasn't confirmed yet. */
export type DisplayTask = TaskView & { pending?: boolean };

/**
 * One task. PENDING rows have a Complete button (FR-02, TECH-SPEC §5): the row
 * flips to COMPLETE optimistically, and `refresh()` then delivers the server's
 * view. On an error (NOT_FOUND, CONFLICT, …) the optimistic status reverts
 * when the action ends, and the message is shown. COMPLETE rows, and rows the
 * server hasn't confirmed yet, have no button. The status shown is only ever
 * the server's, or the optimistic one; the row decides nothing.
 */
export function TaskRow({ task }: { task: DisplayTask }) {
  const [status, setOptimisticStatus] = useOptimistic(task.status);
  const [isCompleting, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  function complete() {
    setError(null);
    startTransition(async () => {
      setOptimisticStatus("COMPLETE");
      const result = await completeTaskAction({ title: task.title });
      if (!result.ok) setError(result.error.message);
    });
  }

  return (
    <li
      aria-busy={task.pending || isCompleting || undefined}
      className={`flex items-baseline justify-between gap-4 py-3 ${task.pending ? "opacity-50" : ""}`}
    >
      <span className="flex flex-col gap-1">
        <span>{task.title}</span>
        {error && (
          <span id={errorId} className="text-sm text-red-600">
            {error}
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-baseline gap-3 text-sm text-neutral-500">
        <span>{task.priority}</span>
        <span>{task.dueDate ? <LocalTime dateTime={task.dueDate} /> : "No due date"}</span>
        <span>{status}</span>
        {status === "PENDING" && !task.pending && (
          <button
            type="button"
            onClick={complete}
            aria-describedby={error ? errorId : undefined}
            className="rounded-md border border-neutral-300 px-2 py-1 text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Complete
          </button>
        )}
      </span>
    </li>
  );
}
