import { describe, expect, it } from "vitest";
import { isValidationError } from "@/domain/shared/errors";
import { parseInput } from "../shared/parse-input";
import { createTaskInput } from "./create-task";

const parse = (input: unknown) => parseInput(createTaskInput, input);

/**
 * Returns the error `parse` throws. Errors are checked with the `is*` guards,
 * never class identity (ADR-008).
 */
function parseError(input: unknown): unknown {
  try {
    parse(input);
  } catch (error) {
    return error;
  }
  return expect.unreachable("expected the input to be rejected");
}

function fieldErrorsFor(input: unknown): Record<string, string[]> {
  const error = parseError(input);
  if (!isValidationError(error)) return expect.unreachable("expected a ValidationError");
  return error.fieldErrors;
}

describe("FR-01 / D-05 / D-06: createTask input", () => {
  it("accepts a due date with Z or a numeric offset, as the same absolute instant", () => {
    const utc = parse({ title: "a", priority: "HIGH", dueDate: "2026-12-03T17:00:00Z" });
    const paris = parse({ title: "a", priority: "HIGH", dueDate: "2026-12-03T18:00:00+01:00" });

    expect(paris.dueDate?.getTime()).toBe(utc.dueDate?.getTime());
  });

  it.each([
    ["date-only", "2026-12-03"],
    ["no offset", "2026-12-03T17:00:00"],
    ["not a date", "tomorrow"],
  ])("rejects a due date that is %s", (_, dueDate) => {
    expect(isValidationError(parseError({ title: "a", priority: "HIGH", dueDate }))).toBe(true);
  });

  it.each(["high", "URGENT", ""])("rejects priority %j (exact uppercase only)", (priority) => {
    expect(isValidationError(parseError({ title: "a", priority }))).toBe(true);
  });

  it("names the allowed priorities in the error message", () => {
    expect(fieldErrorsFor({ title: "a", priority: "URGENT" }).priority).toEqual([
      "Priority must be one of HIGH, MEDIUM, LOW.",
    ]);
  });

  it("treats a missing or null due date as no due date", () => {
    expect(parse({ title: "a", priority: "LOW" }).dueDate).toBeNull();
    expect(parse({ title: "a", priority: "LOW", dueDate: null }).dueDate).toBeNull();
  });
});

describe("FR-01 / NFR-02: createTask input rejects unknown fields", () => {
  it("rejects an unknown field and reports it under its own name", () => {
    const fieldErrors = fieldErrorsFor({ title: "a", priority: "HIGH", extra: 1 });

    expect(fieldErrors).toEqual({ extra: ["Unknown field."] });
  });

  it("reports each unknown field separately, alongside other field errors", () => {
    const fieldErrors = fieldErrorsFor({ title: "a", priority: "URGENT", id: 7, owner: "x" });

    expect(fieldErrors).toEqual({
      priority: ["Priority must be one of HIGH, MEDIUM, LOW."],
      id: ["Unknown field."],
      owner: ["Unknown field."],
    });
  });
});
