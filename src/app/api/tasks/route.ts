import { connection, type NextRequest } from "next/server";
import { getContainer } from "@/composition/container";
import { getRequestContext } from "@/presentation/shared/request-context";
import { queryTasks } from "@/presentation/task/http/query";
import { collection, json, readJsonBody, withProblemDetails } from "@/presentation/task/http/responses";
import { toTaskView } from "@/presentation/task/task-view";

/**
 * HTTP adapter over the same use cases the UI uses. Exists so non-web clients
 * (scripts, agents, a future mobile app) have a stable contract that Server
 * Actions do not provide. Contract: docs/specs/openapi.yaml. HTTP-only parsing
 * lives in presentation/task/http/; this file only delegates.
 */

export async function GET(request: NextRequest) {
  await connection();
  return withProblemDetails(async () => collection(await queryTasks(request.nextUrl.searchParams)));
}

export async function POST(request: Request) {
  return withProblemDetails(async () => {
    const task = await getContainer().createTask(await getRequestContext(), await readJsonBody(request));
    return json(toTaskView(task), 201);
  });
}
