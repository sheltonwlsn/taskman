import { z } from "zod";
import { ValidationError } from "@/domain/shared/errors";

const UNKNOWN_FIELD = "Unknown field.";

/**
 * Parse untrusted input at the application boundary. Converts Zod failures into
 * the core's own ValidationError so adapters only ever handle one error shape.
 *
 * Strict schemas reject unknown fields (NFR-02). Each unknown field is reported
 * under its own name, e.g. `{ extra: ["Unknown field."] }`, so a client can see
 * which field to remove.
 */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fieldErrors: Record<string, string[]> = {};
  const add = (path: PropertyKey[], message: string) => {
    const key = path.length > 0 ? path.map(String).join(".") : "_";
    (fieldErrors[key] ??= []).push(message);
  };

  for (const issue of result.error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) add([...issue.path, key], UNKNOWN_FIELD);
    } else {
      add(issue.path, issue.message);
    }
  }
  throw new ValidationError("Invalid input.", fieldErrors);
}
