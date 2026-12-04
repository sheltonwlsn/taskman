import { completeTaskFromHttp } from "@/presentation/task/http/complete";
import { json, withProblemDetails } from "@/presentation/task/http/responses";

/**
 * `PATCH /api/tasks/{title}` with `{ "status": "COMPLETE" }` completes a task
 * (FR-02, TD-05 B). Contract: docs/specs/openapi.yaml. The path is decoded and
 * the body parsed in presentation/task/http/complete.ts; this file only delegates.
 */
export async function PATCH(request: Request) {
  return withProblemDetails(async () => json(await completeTaskFromHttp(request)));
}
