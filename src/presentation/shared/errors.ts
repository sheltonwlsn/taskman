import {
  isConflictError,
  isDomainError,
  isNotFoundError,
  isValidationError,
} from "@/domain/shared/errors";

/**
 * The one place core errors are mapped for the outside world (D-08). Server
 * Actions get `ActionResult`; the HTTP API gets RFC 9457 Problem Details
 * (TD-07). Both are built from `toErrorPayload`, so they always agree.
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

/**
 * RFC 9457 Problem Details with the extension members `code` (stable,
 * machine-readable) and `errors` (field name -> messages, validation only).
 * Contract: `Problem` in docs/specs/openapi.yaml.
 */
export interface ProblemDetails {
  type: "about:blank";
  title: string;
  status: number;
  detail: string;
  code: string;
  errors?: Record<string, string[]>;
}

const STATUS_TITLES: Record<number, string> = {
  400: "Bad Request",
  404: "Not Found",
  409: "Conflict",
  500: "Internal Server Error",
};

export function toProblemDetails(error: unknown): ProblemDetails {
  const status = httpStatusFor(error);
  const { code, message, fieldErrors } = toErrorPayload(error);
  const problem: ProblemDetails = {
    type: "about:blank",
    title: STATUS_TITLES[status],
    status,
    detail: message,
    code,
  };
  if (fieldErrors && Object.keys(fieldErrors).length > 0) problem.errors = fieldErrors;
  return problem;
}
