import type { IdGenerator } from "@/application/shared/ports";

/** Opaque, URL-safe ids (TD-14). Tests pass a fixed sequence instead. */
export const randomIdGenerator: IdGenerator = {
  next: () => crypto.randomUUID(),
};
