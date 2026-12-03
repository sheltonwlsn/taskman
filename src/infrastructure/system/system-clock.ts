import type { Clock } from "@/application/shared/ports";

export const systemClock: Clock = {
  now: () => new Date(),
};
