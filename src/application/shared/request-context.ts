/**
 * Who is performing an operation. Every use case receives this.
 *
 * Today there is no auth: presentation always supplies a single fixed actor.
 * When auth arrives, only the code that *builds* the context changes; use cases
 * already scope every read/write to `actor.id`.
 */
export interface Actor {
  readonly id: string;
}

export interface RequestContext {
  readonly actor: Actor;
}
