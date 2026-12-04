import { describe, expect, it } from "vitest";
import { isValidationError } from "@/domain/shared/errors";
import { parseInput } from "../shared/parse-input";
import { tagTaskInput } from "./tag-task";

/** Field errors from a rejected input. Errors are checked with the `is*` guards, never class identity (ADR-008). */
function fieldErrorsFor(input: unknown): Record<string, string[]> {
  try {
    parseInput(tagTaskInput, input);
  } catch (error) {
    if (!isValidationError(error)) return expect.unreachable("expected a ValidationError");
    return error.fieldErrors;
  }
  return expect.unreachable("expected the input to be rejected");
}

describe("FR-07 / NFR-02: tagTask input", () => {
  it("accepts a tag id and a title, unchanged", () => {
    expect(parseInput(tagTaskInput, { tagId: "tag-1", title: "  Buy milk " })).toEqual({
      tagId: "tag-1",
      title: "  Buy milk ",
    });
  });

  it("rejects missing fields, keyed by field", () => {
    expect(fieldErrorsFor({})).toEqual({
      tagId: ["Tag id is required."],
      title: ["Title is required."],
    });
  });

  it.each(["", "   "])("rejects a blank title %j as a validation error, not a lookup", (title) => {
    expect(fieldErrorsFor({ tagId: "tag-1", title })).toEqual({ title: ["Title is required."] });
  });

  it.each(["", "   "])("rejects a blank tag id %j", (tagId) => {
    expect(fieldErrorsFor({ tagId, title: "Buy milk" })).toEqual({ tagId: ["Tag id is required."] });
  });

  it("rejects each unknown field under its own name", () => {
    expect(fieldErrorsFor({ tagId: "tag-1", title: "Buy milk", tags: [] })).toEqual({
      tags: ["Unknown field."],
    });
  });
});
