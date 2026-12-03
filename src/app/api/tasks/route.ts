import { connection } from "next/server";
import { getContainer } from "@/composition/container";
import { httpStatusFor, toErrorPayload } from "@/presentation/shared/errors";
import { getRequestContext } from "@/presentation/shared/request-context";
import { toTaskView } from "@/presentation/task/task-view";

/**
 * HTTP adapter over the same use cases the UI uses. Exists so non-web clients
 * (scripts, agents, a future mobile app) have a stable contract that Server
 * Actions do not provide.
 */

export async function GET() {
  await connection();
  try {
    const tasks = await getContainer().listTasks(await getRequestContext());
    return Response.json({ data: tasks.map(toTaskView) });
  } catch (error) {
    return Response.json({ error: toErrorPayload(error) }, { status: httpStatusFor(error) });
  }
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => null);
    const task = await getContainer().createTask(await getRequestContext(), body);
    return Response.json({ data: toTaskView(task) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: toErrorPayload(error) }, { status: httpStatusFor(error) });
  }
}
