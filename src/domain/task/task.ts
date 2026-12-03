import { ValidationError } from "../shared/errors";

/**
 * PLACEHOLDER MODEL — the walking skeleton only.
 * The real Task model is defined by the upcoming spec; extend it here first,
 * then let the application and infrastructure layers follow.
 */

export const TASK_STATUSES = ["todo", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_TITLE_MAX_LENGTH = 200;

export interface Task {
  readonly id: string;
  /** Owning actor. Single user today; becomes the auth boundary later. */
  readonly ownerId: string;
  readonly title: string;
  readonly status: TaskStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface NewTaskProps {
  id: string;
  ownerId: string;
  title: string;
  now: Date;
}

/**
 * Factory that enforces the Task invariants. Pure: ids and time are passed in,
 * never generated here, so behaviour is deterministic and easy to test.
 */
export function createTask(props: NewTaskProps): Task {
  const title = normalizeTitle(props.title);

  return {
    id: props.id,
    ownerId: props.ownerId,
    title,
    status: "todo",
    createdAt: props.now,
    updatedAt: props.now,
  };
}

function normalizeTitle(raw: string): string {
  const title = raw.trim();

  if (title.length === 0) {
    throw new ValidationError("Task title is required.", {
      title: ["Title is required."],
    });
  }
  if (title.length > TASK_TITLE_MAX_LENGTH) {
    throw new ValidationError("Task title is too long.", {
      title: [`Title must be at most ${TASK_TITLE_MAX_LENGTH} characters.`],
    });
  }

  return title;
}
