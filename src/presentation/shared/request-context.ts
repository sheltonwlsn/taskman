import "server-only";
import type { RequestContext } from "@/application/shared/request-context";

/**
 * AUTH SEAM. There is no authentication and tasks have no owner (BRIEF D-09).
 * Every request acts as one fixed local actor. When users are introduced,
 * resolve the session here (cookies/headers) and return the real actor.
 */
const LOCAL_ACTOR_ID = "local-user";

export async function getRequestContext(): Promise<RequestContext> {
  return { actor: { id: LOCAL_ACTOR_ID } };
}
