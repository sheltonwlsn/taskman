import { connection, type NextRequest } from "next/server";
import { createTaskFromHttp } from "@/presentation/task/http/create";
import { queryTasks } from "@/presentation/task/http/query";
import { collection, json, withProblemDetails } from "@/presentation/task/http/responses";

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
  return withProblemDetails(async () => json(await createTaskFromHttp(request), 201));
}
