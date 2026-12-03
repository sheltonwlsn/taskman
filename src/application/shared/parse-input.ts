import { z } from "zod";
import { ValidationError } from "@/domain/shared/errors";

/**
 * Parse untrusted input at the application boundary. Converts Zod failures into
 * the core's own ValidationError so adapters only ever handle one error shape.
 */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  throw new ValidationError("Invalid input.", fieldErrors);
}
