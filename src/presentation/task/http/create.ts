import { getContainer } from "@/composition/container";
import { getRequestContext } from "../../shared/request-context";
import { toTaskView, type TaskView } from "../task-view";
import { readJsonBody } from "./responses";

/**
 * `POST /api/tasks` (FR-01). The JSON body goes to the use case as is: the use
 * case's strict schema validates it, so the UI and the API get identical
 * checks (NFR-02). Malformed JSON is a 400 from `readJsonBody`.
 */
export async function createTaskFromHttp(request: Request): Promise<TaskView> {
  const task = await getContainer().createTask(await getRequestContext(), await readJsonBody(request));
  return toTaskView(task);
}
