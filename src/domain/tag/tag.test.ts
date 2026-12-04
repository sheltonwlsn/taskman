import { describe, expect, it } from "vitest";
import { isDomainError, isValidationError } from "../shared/errors";
import { createTag, toTagKey } from "./tag";

function thrownBy(action: () => unknown): unknown {
  try {
    action();
  } catch (error) {
    return error;
  }
  throw new Error("Expected the action to throw.");
}

describe("FR-05 / D-12: createTag", () => {
  it("trims the name and keeps the given id", () => {
    expect(createTag({ id: "tag-1", name: "  Urgent  " })).toEqual({ id: "tag-1", name: "Urgent" });
  });

  it.each(["", "   ", "\n\t"])("rejects a blank or whitespace-only name (%j) as a ValidationError on name", (name) => {
    const error = thrownBy(() => createTag({ id: "tag-1", name }));

    expect(isValidationError(error)).toBe(true);
    expect(isValidationError(error) && error.fieldErrors).toEqual({ name: ["Name is required."] });
  });

  it("keeps a long name: there is no maximum length (D-13)", () => {
    const name = "x".repeat(5_000);

    expect(createTag({ id: "tag-1", name }).name).toBe(name);
  });

  it.each(["", "   "])("rejects a blank id (%j) as a plain Error, a wiring bug rather than client input", (id) => {
    const error = thrownBy(() => createTag({ id, name: "Urgent" }));

    expect(error).toMatchObject({ message: expect.stringMatching(/\bid\b/) });
    expect(isDomainError(error)).toBe(false);
  });
});

describe("FR-05 / D-12: toTagKey", () => {
  it("ignores case and surrounding whitespace", () => {
    expect(toTagKey("  URGENT ")).toBe(toTagKey("urgent"));
    expect(toTagKey("Urgent")).toBe("urgent");
  });

  it("keeps inner whitespace, so different names stay different", () => {
    expect(toTagKey("to do")).not.toBe(toTagKey("todo"));
  });
});
