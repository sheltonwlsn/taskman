import type { Priority, Task, TaskStatus } from "@/domain/task/task";

/**
 * What the UI and HTTP API see. Plain JSON (dates as ISO 8601 UTC strings) so
 * it crosses the server/client and network boundaries unchanged, and so domain
 * changes don't automatically become API changes.
 */
export interface TaskView {
  title: string;
  priority: Priority;
  dueDate: string | null;
  status: TaskStatus;
}

export function toTaskView(task: Task): TaskView {
  return {
    title: task.title,
    priority: task.priority,
    dueDate: task.dueDate?.toISOString() ?? null,
    status: task.status,
  };
}
