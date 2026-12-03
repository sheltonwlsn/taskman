/**
 * Who is performing an operation. Every use case receives this as its first
 * argument, even though nothing reads it yet.
 *
 * Tasks have no owner (BRIEF D-09); this is the cheap seam that lets users and
 * permissions be added later without changing any use case signature.
 */
export interface Actor {
  readonly id: string;
}

export interface RequestContext {
  readonly actor: Actor;
}
