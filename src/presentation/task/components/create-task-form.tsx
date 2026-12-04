"use client";

import { createContext, use, useOptimistic, useState, type ReactNode } from "react";
import { PRIORITIES } from "@/domain/task/task";
import type { AppErrorPayload } from "../../shared/errors";
import { createTaskAction } from "../actions";
import type { TaskView } from "../task-view";
import type { DisplayTask } from "./task-row";

type Field = "title" | "priority" | "dueDate";

const inputClass =
  "rounded-md border border-neutral-300 bg-transparent px-3 py-2 outline-none focus:border-neutral-500 dark:border-neutral-700";

interface PendingTasks {
  pending: DisplayTask[];
  /** Null when the current view doesn't show optimistic rows. */
  add: ((task: DisplayTask) => void) | null;
}

const PendingTasksContext = createContext<PendingTasks>({ pending: [], add: null });

/**
 * Shares tasks being created between the form and the list. The rows are
 * optimistic: they disappear when the action's transition ends, by which time
 * `refresh()` has delivered the server's list. §9.2: enabled only in `view=all`;
 * in a filtered view the server's refresh places the new task, or leaves it out.
 */
export function PendingTasksProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [pending, add] = useOptimistic<DisplayTask[], DisplayTask>([], (current, task) => [...current, task]);
  return <PendingTasksContext value={{ pending, add: enabled ? add : null }}>{children}</PendingTasksContext>;
}

export function usePendingTasks(): DisplayTask[] {
  return use(PendingTasksContext).pending;
}

/**
 * Thin UI entry point (BRIEF "Entry points"). Holds no business rules: the
 * server validates everything and this component only displays the outcome.
 */
export function CreateTaskForm() {
  const addPending = use(PendingTasksContext).add;
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("");
  // <input type="datetime-local"> yields local wall-clock time with no offset.
  const [dueLocal, setDueLocal] = useState("");
  const [error, setError] = useState<AppErrorPayload | null>(null);

  async function submit() {
    setError(null);
    // D-06: send an absolute instant. The browser resolves its own timezone.
    const dueDate = dueLocal ? new Date(dueLocal).toISOString() : null;

    if (addPending && title.trim() && priority) {
      addPending({
        title: title.trim(),
        priority: priority as TaskView["priority"],
        dueDate,
        status: "PENDING",
        pending: true,
      });
    }

    const result = await createTaskAction({
      title,
      priority: priority as TaskView["priority"],
      dueDate,
    });
    if (result.ok) {
      setTitle("");
      setPriority("");
      setDueLocal("");
    } else {
      setError(result.error);
    }
  }

  const fieldError = (field: Field) => error?.fieldErrors?.[field]?.[0];
  const describe = (field: Field) =>
    fieldError(field)
      ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` }
      : {};
  const formError = error && !error.fieldErrors ? error.message : undefined;

  return (
    <form action={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
          className={inputClass}
          {...describe("title")}
        />
        <FieldError field="title" message={fieldError("title")} />
      </div>

      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="priority" className="text-sm font-medium">
            Priority
          </label>
          <select
            id="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className={inputClass}
            {...describe("priority")}
          >
            <option value="">Select priority</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <FieldError field="priority" message={fieldError("priority")} />
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="dueDate" className="text-sm font-medium">
            Due date (optional)
          </label>
          <input
            id="dueDate"
            type="datetime-local"
            value={dueLocal}
            onChange={(e) => setDueLocal(e.target.value)}
            className={inputClass}
            {...describe("dueDate")}
          />
          <FieldError field="dueDate" message={fieldError("dueDate")} />
        </div>
      </div>

      <button
        type="submit"
        className="self-start rounded-md bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
      >
        Add task
      </button>
      {formError && (
        <p id="form-error" className="text-sm text-red-600">
          {formError}
        </p>
      )}
    </form>
  );
}

function FieldError({ field, message }: { field: Field; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${field}-error`} className="text-sm text-red-600">
      {message}
    </p>
  );
}
