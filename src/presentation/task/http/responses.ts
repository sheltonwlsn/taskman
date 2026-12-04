import { ValidationError } from "@/domain/shared/errors";
import { toProblemDetails } from "../../shared/errors";

/**
 * HTTP shapes for the route handlers in app/api (TD-07, TD-12; contract in
 * docs/specs/openapi.yaml):
 * - single resources are returned bare;
 * - collections as `{ data: [...] }`, leaving room for metadata later;
 * - errors as RFC 9457 `application/problem+json`.
 */

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export function collection<T>(items: T[]): Response {
  return json({ data: items });
}

export function problem(error: unknown): Response {
  const details = toProblemDetails(error);
  return new Response(JSON.stringify(details), {
    status: details.status,
    headers: { "content-type": "application/problem+json" },
  });
}

/** Runs a handler and turns anything it throws into a Problem response. */
export async function withProblemDetails(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    return problem(error);
  }
}

/**
 * Reads the request body as JSON whatever its Content-Type (TD-12). A missing
 * or malformed body is a 400, never a 500 (NFR-02). The shape is checked by the
 * use case's strict schema, not here.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
}
