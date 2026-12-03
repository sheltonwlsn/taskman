"use client";

import { useOptimistic, useState } from "react";
import { PRIORITIES } from "@/domain/task/task";
import type { AppErrorPayload } from "../../shared/errors";
import { createTaskAction } from "../actions";
import type { TaskView } from "../task-view";

type DisplayTask = TaskView & { pending?: boolean };
type Field = "title" | "priority" | "dueDate";

const inputClass =
  "rounded-md border border-neutral-300 bg-transparent px-3 py-2 outline-none focus:border-neutral-500 dark:border-neutral-700";

/**
 * Thin UI entry point (BRIEF "Entry points"). Holds no business rules: the
 * server validates everything and this component only displays the outcome.
 */
export function TasksPanel({ tasks }: { tasks: TaskView[] }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("");
  // <input type="datetime-local"> yields local wall-clock time with no offset.
  const [dueLocal, setDueLocal] = useState("");
  const [error, setError] = useState<AppErrorPayload | null>(null);
  const [optimisticTasks, addOptimisticTask] = useOptimistic<DisplayTask[], DisplayTask>(
    tasks,
    (current, task) => [...current, task],
  );

  async function submit() {
    setError(null);
    // D-06: send an absolute instant. The browser resolves its own timezone.
    const dueDate = dueLocal ? new Date(dueLocal).toISOString() : null;

    if (title.trim() && priority) {
      addOptimisticTask({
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
    <section className="flex flex-col gap-6">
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

      {optimisticTasks.length === 0 ? (
        <p className="text-neutral-500">No tasks yet.</p>
      ) : (
        <ul aria-label="Tasks" className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800">
          {optimisticTasks.map((task) => (
            <li
              key={task.title}
              aria-busy={task.pending || undefined}
              className={`flex items-baseline justify-between gap-4 py-3 ${task.pending ? "opacity-50" : ""}`}
            >
              <span>{task.title}</span>
              <span className="flex shrink-0 gap-3 text-sm text-neutral-500">
                <span>{task.priority}</span>
                <span>{task.dueDate ? new Date(task.dueDate).toLocaleString() : "No due date"}</span>
                <span>{task.status}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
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
