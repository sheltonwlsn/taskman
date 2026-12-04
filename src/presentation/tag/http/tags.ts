import { z } from "zod";
import { parseInput } from "@/application/shared/parse-input";
import { getContainer } from "@/composition/container";
import { ValidationError } from "@/domain/shared/errors";
import { getRequestContext } from "../../shared/request-context";
import { collection, json, readJsonBody, withProblemDetails } from "@/presentation/task/http/responses";
import { toTaskView } from "@/presentation/task/task-view";
import { toTagView } from "../tag-view";

/**
 * HTTP-only parsing and handler bodies for `/api/tags` (TECH-SPEC §14.5,
 * TD-15 A, TD-16 A; contract in docs/specs/openapi.yaml). Route files in
 * app/api/tags/ only delegate here. Response helpers come from
 * presentation/task/http/responses (TD-07, TD-12), not copies.
 *
 * `tagId` is the opaque path value as Next.js hands it over, with no extra
 * decoding. Any non-blank id that matches no tag is a 404 from the use case; a
 * blank one fails the use case's input check and is a 400 (TECH-SPEC §14.5).
 */

/**
 * The tagging body (TD-15). Parsed strictly before the use case runs, so a body
 * that carries `tagId` (or any other field) is a 400 keyed by that field. The
 * tag comes only from the path: the body is never spread into the use-case input.
 */
const tagTaskBody = z.strictObject({
  title: z.string({ error: "Title is required." }),
});

/** Both tag GETs take no query parameters; any parameter is a 400 (the TD-06 rule). */
function rejectQueryParameters(searchParams: URLSearchParams): void {
  if (searchParams.size > 0) {
    throw new ValidationError("Invalid query parameters. Supported combinations: (no parameters).");
  }
}

/** `GET /api/tags` (FR-06): `200 { data: Tag[] }` in creation order. */
export function listTags(searchParams: URLSearchParams): Promise<Response> {
  return withProblemDetails(async () => {
    rejectQueryParameters(searchParams);
    const tags = await getContainer().listTags(await getRequestContext());
    return collection(tags.map(toTagView));
  });
}

/** `POST /api/tags` (FR-05): `201 Tag`. */
export function createTag(request: Request): Promise<Response> {
  return withProblemDetails(async () => {
    const tag = await getContainer().createTag(await getRequestContext(), await readJsonBody(request));
    return json(toTagView(tag), 201);
  });
}

/** `POST /api/tags/{tagId}/tasks` (FR-07): `201 Task`, the tagged task. */
export function tagTask(request: Request, tagId: string): Promise<Response> {
  return withProblemDetails(async () => {
    const { title } = parseInput(tagTaskBody, await readJsonBody(request));
    const task = await getContainer().tagTask(await getRequestContext(), { tagId, title });
    return json(toTaskView(task), 201);
  });
}

/** `GET /api/tags/{tagId}/tasks` (FR-08): `200 { data: Task[] }`, PENDING first (D-16). */
export function listTasksByTag(searchParams: URLSearchParams, tagId: string): Promise<Response> {
  return withProblemDetails(async () => {
    rejectQueryParameters(searchParams);
    const tasks = await getContainer().listTasksByTag(await getRequestContext(), { tagId });
    return collection(tasks.map(toTaskView));
  });
}
