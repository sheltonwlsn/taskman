import { describe, expect, it } from "vitest";
import { isValidationError } from "../shared/errors";
import { createTask, toTaskKey } from "./task";

/** Errors are detected with the `is*` guards, never class identity (ADR-008). */
function thrownBy(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return expect.unreachable("expected the call to throw");
}

describe("FR-01 / D-07: createTask", () => {
  it("trims the title, starts PENDING and defaults to no due date", () => {
    const task = createTask({ title: "  Ship it  ", priority: "HIGH" });

    expect(task).toEqual({ title: "Ship it", priority: "HIGH", dueDate: null, status: "PENDING" });
  });

  it.each(["", "   ", "\n\t"])("rejects a blank title (%j)", (title) => {
    expect(thrownBy(() => createTask({ title, priority: "LOW" }))).toSatisfy(isValidationError);
  });

  it("rejects an invalid due date", () => {
    expect(
      thrownBy(() => createTask({ title: "x", priority: "LOW", dueDate: new Date("not a date") })),
    ).toSatisfy(isValidationError);
  });

  it("does not share the caller's Date instance", () => {
    const due = new Date("2026-12-24T09:00:00Z");
    const task = createTask({ title: "x", priority: "LOW", dueDate: due });

    due.setUTCFullYear(2000);
    expect(task.dueDate?.toISOString()).toBe("2026-12-24T09:00:00.000Z");
  });
});

describe("D-01: toTaskKey (provisional rule, OQ-01)", () => {
  it("treats titles differing only in case or surrounding whitespace as the same task", () => {
    expect(toTaskKey("  Buy Milk ")).toBe(toTaskKey("buy milk"));
  });
});
