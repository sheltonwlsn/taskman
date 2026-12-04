import { describe, expect, it } from "vitest";
import { isValidationError } from "@/domain/shared/errors";
import { parseInput } from "../shared/parse-input";
import { createTagInput } from "./create-tag";

/** Field errors from a rejected input. Errors are checked with the `is*` guards, never class identity (ADR-008). */
function fieldErrorsFor(input: unknown): Record<string, string[]> {
  try {
    parseInput(createTagInput, input);
  } catch (error) {
    if (!isValidationError(error)) return expect.unreachable("expected a ValidationError");
    return error.fieldErrors;
  }
  return expect.unreachable("expected the input to be rejected");
}

describe("FR-05 / NFR-02: createTag input", () => {
  it("accepts a name", () => {
    expect(parseInput(createTagInput, { name: "Urgent" })).toEqual({ name: "Urgent" });
  });

  it("rejects a missing name, keyed by field", () => {
    expect(fieldErrorsFor({})).toEqual({ name: ["Name is required."] });
  });

  it("rejects a name that is not a string, keyed by field", () => {
    expect(fieldErrorsFor({ name: 7 })).toEqual({ name: ["Name is required."] });
  });

  it("rejects each unknown field under its own name", () => {
    expect(fieldErrorsFor({ name: "Urgent", id: "x", color: "red" })).toEqual({
      id: ["Unknown field."],
      color: ["Unknown field."],
    });
  });

  it("rejects a body that is not an object", () => {
    expect(Object.keys(fieldErrorsFor("Urgent"))).toEqual(["_"]);
  });
});
