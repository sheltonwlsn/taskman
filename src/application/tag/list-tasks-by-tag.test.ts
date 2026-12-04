import { describe, expect, it } from "vitest";
import { isValidationError } from "@/domain/shared/errors";
import { parseInput } from "../shared/parse-input";
import { listTasksByTagInput } from "./list-tasks-by-tag";

/** Field errors from a rejected input. Errors are checked with the `is*` guards, never class identity (ADR-008). */
function fieldErrorsFor(input: unknown): Record<string, string[]> {
  try {
    parseInput(listTasksByTagInput, input);
  } catch (error) {
    if (!isValidationError(error)) return expect.unreachable("expected a ValidationError");
    return error.fieldErrors;
  }
  return expect.unreachable("expected the input to be rejected");
}

describe("FR-08 / NFR-02: listTasksByTag input", () => {
  it("accepts a tag id, unchanged", () => {
    expect(parseInput(listTasksByTagInput, { tagId: "tag-1" })).toEqual({ tagId: "tag-1" });
  });

  it.each([{}, { tagId: "" }, { tagId: "  " }, { tagId: 1 }])("rejects %j, keyed by field", (input) => {
    expect(fieldErrorsFor(input)).toEqual({ tagId: ["Tag id is required."] });
  });

  it("rejects each unknown field under its own name", () => {
    expect(fieldErrorsFor({ tagId: "tag-1", status: "PENDING" })).toEqual({ status: ["Unknown field."] });
  });
});
