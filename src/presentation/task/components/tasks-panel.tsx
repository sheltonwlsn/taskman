"use client";

import { useOptimistic, useState } from "react";
import { createTaskAction } from "../actions";
import type { TaskView } from "../task-view";

type DisplayTask = TaskView & { pending?: boolean };

export function TasksPanel({ tasks }: { tasks: TaskView[] }) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [optimisticTasks, addOptimisticTask] = useOptimistic<DisplayTask[], DisplayTask>(
    tasks,
    (current, task) => [task, ...current],
  );

  async function submit() {
    setError(null);

    // Only show an optimistic row when the input could plausibly be valid.
    // The server stays the single source of truth for validation rules.
    if (title.trim()) {
      addOptimisticTask({
        id: `optimistic-${crypto.randomUUID()}`,
        title: title.trim(),
        status: "todo",
        createdAt: new Date().toISOString(),
        pending: true,
      });
    }

    const result = await createTaskAction({ title });
    if (result.ok) {
      setTitle("");
    } else {
      setError(result.error.fieldErrors?.title?.[0] ?? result.error.message);
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <form action={submit} className="flex gap-2">
        <label htmlFor="task-title" className="sr-only">
          Task title
        </label>
        <input
          id="task-title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "task-title-error" : undefined}
          className="flex-1 rounded-md border border-neutral-300 bg-transparent px-3 py-2 outline-none focus:border-neutral-500 dark:border-neutral-700"
        />
        <button
          type="submit"
          className="rounded-md bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          Add task
        </button>
      </form>

      {error && (
        <p id="task-title-error" role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {optimisticTasks.length === 0 ? (
        <p className="text-neutral-500">No tasks yet.</p>
      ) : (
        <ul aria-label="Tasks" className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800">
          {optimisticTasks.map((task) => (
            <li
              key={task.id}
              aria-busy={task.pending || undefined}
              className={`py-3 ${task.pending ? "opacity-50" : ""}`}
            >
              {task.title}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
