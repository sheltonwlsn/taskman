import {
  isConflictError,
  isDomainError,
  isNotFoundError,
  isValidationError,
} from "@/domain/shared/errors";

/**
 * Serializable error shape shared by Server Actions and the HTTP API.
 * Unknown errors are logged and returned as a generic message so internals
 * never leak to the client.
 */
export interface AppErrorPayload {
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: AppErrorPayload };

export function toErrorPayload(error: unknown): AppErrorPayload {
  if (isValidationError(error)) {
    return { code: error.code, message: error.message, fieldErrors: error.fieldErrors };
  }
  if (isDomainError(error)) {
    return { code: error.code, message: error.message };
  }
  console.error(error);
  return { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." };
}

export function httpStatusFor(error: unknown): number {
  if (isValidationError(error)) return 400;
  if (isNotFoundError(error)) return 404;
  if (isConflictError(error)) return 409;
  return 500;
}
