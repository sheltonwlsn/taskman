import { z } from "zod";
import type { RequestContext } from "@/application/shared/request-context";
import { parseInput } from "@/application/shared/parse-input";
import { listTasksByPriorityInput } from "@/application/task/list-tasks-by-priority";
import { getContainer } from "@/composition/container";
import { ValidationError, isValidationError } from "@/domain/shared/errors";
import type { Task } from "@/domain/task/task";
import { getRequestContext } from "../../shared/request-context";
import { toTaskView, type TaskView } from "../task-view";

/**
 * TD-06: `GET /api/tasks` supports exact query-parameter combinations, each
 * backed by one use case. Names and values match exactly and case-sensitively.
 * Anything else is a 400 that lists the supported combinations: unknown,
 * repeated or empty parameters, case variants and partial combinations.
 */
interface TaskQuery {
  /** How the combination is shown to clients in a 400, e.g. "overdue=true". */
  readonly combination: string;
  /** The exact parameter names of this combination. */
  readonly names: readonly string[];
  /** Validates the values with a strict schema; returns the use-case call. */
  readonly bind: (params: Record<string, string>) => (ctx: RequestContext) => Promise<Task[]>;
}

function defineQuery<S extends z.ZodObject>(
  combination: string,
  params: S,
  run: (ctx: RequestContext, params: z.output<S>) => Promise<Task[]>,
): TaskQuery {
  return {
    combination,
    names: Object.keys(params.shape),
    bind: (raw) => {
      const parsed = parseInput(params, raw);
      return (ctx) => run(ctx, parsed);
    },
  };
}

/**
 * The dispatch table: one entry per supported combination (TD-06). `{}` lists
 * all tasks in insertion order; FR-03 lists PENDING tasks of one priority;
 * FR-04 lists overdue tasks.
 */
const TASK_QUERIES: readonly TaskQuery[] = [
  defineQuery("(no parameters)", z.strictObject({}), (ctx) => getContainer().listTasks(ctx)),
  // FR-03. The use case's own `priority` schema, so its D-05 message reaches `errors.priority`.
  defineQuery(
    "status=PENDING&priority=HIGH|MEDIUM|LOW",
    z.strictObject({
      status: z.literal("PENDING", { error: "Status must be PENDING." }),
      ...listTasksByPriorityInput.shape,
    }),
    (ctx, { priority }) => getContainer().listTasksByPriority(ctx, { priority }),
  ),
  defineQuery("overdue=true", z.strictObject({ overdue: z.literal("true") }), (ctx) => getContainer().getOverdueTasks(ctx)),
];

function invalidQuery(fieldErrors: Record<string, string[]> = {}): ValidationError {
  const supported = TASK_QUERIES.map((query) => query.combination).join("; ");
  return new ValidationError(
    `Invalid query parameters. Supported combinations: ${supported}.`,
    fieldErrors,
  );
}

function findQuery(searchParams: URLSearchParams): TaskQuery | undefined {
  const names = [...searchParams.keys()];
  const unique = new Set(names);
  if (unique.size !== names.length) return undefined; // a repeated parameter
  return TASK_QUERIES.find(
    (query) => query.names.length === unique.size && query.names.every((name) => unique.has(name)),
  );
}

/** Resolves the query string to its use case and returns the matching tasks. */
export async function queryTasks(searchParams: URLSearchParams): Promise<TaskView[]> {
  const query = findQuery(searchParams);
  if (!query) throw invalidQuery();

  let run: (ctx: RequestContext) => Promise<Task[]>;
  try {
    run = query.bind(Object.fromEntries(searchParams));
  } catch (error) {
    throw isValidationError(error) ? invalidQuery(error.fieldErrors) : error;
  }

  const tasks = await run(await getRequestContext());
  return tasks.map(toTaskView);
}
