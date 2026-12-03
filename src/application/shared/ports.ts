/**
 * Ports for side effects the core needs but must not own.
 * Implementations live in `src/infrastructure`; tests pass fakes.
 */

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
