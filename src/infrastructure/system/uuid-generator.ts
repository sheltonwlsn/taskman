import { randomUUID } from "node:crypto";
import type { IdGenerator } from "@/application/shared/ports";

export const uuidGenerator: IdGenerator = {
  next: () => randomUUID(),
};
