/**
 * Ports for side effects the core needs but must not own.
 * Implementations live in `src/infrastructure`; tests pass fakes.
 */

/**
 * The only source of "now" (NFR-01). Never call Date.now() / new Date() in
 * domain or application logic; take a Clock and call now().
 */
export interface Clock {
  now(): Date;
}

/**
 * The only source of new ids (TD-14, NFR-01 by analogy). Never call
 * crypto.randomUUID() / Math.random() or import an id library in domain or
 * application logic; take an IdGenerator and call next(). Ids are opaque.
 */
export interface IdGenerator {
  next(): string;
}
