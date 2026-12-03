import type { Task, TaskStatus } from "@/domain/task/task";

/**
 * What the UI and HTTP API see. Plain JSON (dates as ISO strings) so it crosses
 * the server/client and network boundaries unchanged, and so domain changes
 * don't automatically become API changes.
 */
export interface TaskView {
  id: string;
  title: string;
  status: TaskStatus;
  createdAt: string;
}

export function toTaskView(task: Task): TaskView {
  return {
    id: task.id,
    title: task.title,
    status: task.status,
    createdAt: task.createdAt.toISOString(),
  };
}
