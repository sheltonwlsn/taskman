import { z } from "zod";
import { PRIORITIES } from "@/domain/task/task";

/**
 * D-05: a priority is one of the exact uppercase values; the message lists
 * them. The one source for every use case that takes a priority (FR-01, FR-03),
 * so their messages cannot drift apart.
 */
export const priorityInput = z.enum(PRIORITIES, { error: "Priority must be one of HIGH, MEDIUM, LOW." });
