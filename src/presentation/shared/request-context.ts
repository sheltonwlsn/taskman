import "server-only";
import type { RequestContext } from "@/application/shared/request-context";

/**
 * AUTH SEAM. There is no authentication yet: every request acts as one fixed
 * local user. When auth is added, resolve the session here (cookies/headers)
 * and return the real actor — no use case needs to change.
 */
const LOCAL_USER_ID = "local-user";

export async function getRequestContext(): Promise<RequestContext> {
  return { actor: { id: LOCAL_USER_ID } };
}
