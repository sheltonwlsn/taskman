import { describe, expect, it } from "vitest";
import { ValidationError } from "@/domain/shared/errors";
import { parseInput } from "../shared/parse-input";
import { createTaskInput } from "./create-task";

const parse = (input: unknown) => parseInput(createTaskInput, input);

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
    expect(() => parse({ title: "a", priority: "HIGH", dueDate })).toThrow(ValidationError);
  });

  it.each(["high", "URGENT", ""])("rejects priority %j (exact uppercase only)", (priority) => {
    expect(() => parse({ title: "a", priority })).toThrow(ValidationError);
  });

  it("names the allowed priorities in the error message", () => {
    try {
      parse({ title: "a", priority: "URGENT" });
      expect.unreachable();
    } catch (error) {
      expect((error as ValidationError).fieldErrors.priority).toEqual([
        "Priority must be one of HIGH, MEDIUM, LOW.",
      ]);
    }
  });

  it("treats a missing or null due date as no due date", () => {
    expect(parse({ title: "a", priority: "LOW" }).dueDate).toBeNull();
    expect(parse({ title: "a", priority: "LOW", dueDate: null }).dueDate).toBeNull();
  });
});
