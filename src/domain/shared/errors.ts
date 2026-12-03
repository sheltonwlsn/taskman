/**
 * Errors the core (domain + application) raises on purpose. Adapters in the
 * presentation layer map `code` to HTTP statuses / UI messages, so the core
 * never needs to know about transport concerns.
 *
 * Detect them with the `is*` guards below, NOT `instanceof`. Next.js bundles
 * pages and route handlers separately, so the same class can exist twice in one
 * process and `instanceof` silently fails across copies. The guards check a
 * brand registered with Symbol.for(), which is shared process-wide.
 */
const DOMAIN_ERROR = Symbol.for("task-manager/domain-error");

export abstract class DomainError extends Error {
  abstract readonly code: string;
  readonly [DOMAIN_ERROR] = true;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** A business rule (invariant) or input shape was violated. */
export class ValidationError extends DomainError {
  readonly code = "VALIDATION_ERROR";

  constructor(
    message: string,
    /** Field name -> human readable messages. */
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

/** The requested entity does not exist (or is not visible to the caller). */
export class NotFoundError extends DomainError {
  readonly code = "NOT_FOUND";
}

/** The operation clashes with current state (e.g. duplicate identity). */
export class ConflictError extends DomainError {
  readonly code = "CONFLICT";
}

export function isDomainError(error: unknown): error is DomainError {
  return typeof error === "object" && error !== null && DOMAIN_ERROR in error;
}

export function isValidationError(error: unknown): error is ValidationError {
  return isDomainError(error) && error.code === "VALIDATION_ERROR";
}

export function isNotFoundError(error: unknown): error is NotFoundError {
  return isDomainError(error) && error.code === "NOT_FOUND";
}

export function isConflictError(error: unknown): error is ConflictError {
  return isDomainError(error) && error.code === "CONFLICT";
}
