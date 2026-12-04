import { z } from "zod";
import { parseInput } from "@/application/shared/parse-input";
import { getContainer } from "@/composition/container";
import { ValidationError } from "@/domain/shared/errors";
import { getRequestContext } from "../../shared/request-context";
import { toTaskView, type TaskView } from "../task-view";
import { readJsonBody } from "./responses";

/**
 * HTTP shape of `PATCH /api/tasks/{title}` (FR-02; TD-05 B, D-11, TECH-SPEC
 * §8.1 and §8.5). A JSON Merge Patch whose only supported change is
 * `{ "status": "COMPLETE" }`: any other field is editing and any other status
 * is reopening, both out of scope, so both are 400 (NFR-02).
 */
const completeTaskPatch = z.strictObject({
  status: z.literal("COMPLETE", { error: "Status must be COMPLETE: completing is the only supported change." }),
});

/**
 * Decodes the `{title}` path segment, taken raw from the request URL, so this
 * module owns decoding (§8.5) and nothing is decoded twice (Next.js `params`
 * arrive already decoded). An unencoded `/` matches no route at all
 * (documented limit, §8.1).
 *
 * Documented limit (TECH-SPEC §8.1, product owner Dec 4): with Next.js 16.5 a
 * malformed escape such as `%E0%A4%A` fails inside the framework's route
 * preparation, before any handler runs, as a plain-text 500. The catch below
 * is a defensive guard for adapters or framework versions that pass the raw
 * segment through.
 */
export function titleFromPath(url: string): string {
  const { pathname } = new URL(url);
  const segment = pathname.slice(pathname.lastIndexOf("/") + 1);
  try {
    return decodeURIComponent(segment);
  } catch {
    throw new ValidationError("Invalid input.", {
      title: ["Title must be percent-encoded (encodeURIComponent)."],
    });
  }
}

/**
 * Completes the task named in the path. The path is the only source of the
 * title: a `title` in the body is an unknown field, never an override.
 */
export async function completeTaskFromHttp(request: Request): Promise<TaskView> {
  const title = titleFromPath(request.url);
  parseInput(completeTaskPatch, await readJsonBody(request));

  const task = await getContainer().completeTask(await getRequestContext(), { title });
  return toTaskView(task);
}
