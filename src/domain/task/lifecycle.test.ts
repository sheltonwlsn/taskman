import { describe, expect, it } from "vitest";
import { isConflictError } from "../shared/errors";
import { completeTask } from "./lifecycle";
import { createTask, type Task } from "./task";

function thrownBy(action: () => unknown): unknown {
  try {
    action();
  } catch (error) {
    return error;
  }
  throw new Error("Expected the action to throw.");
}

const pending = () =>
  createTask({ title: "Buy milk", priority: "HIGH", dueDate: new Date("2026-12-24T09:00:00Z") });

describe("FR-02 / D-02: completeTask", () => {
  it("returns the task with status COMPLETE and every other attribute unchanged", () => {
    expect(completeTask(pending())).toEqual({
      title: "Buy milk",
      priority: "HIGH",
      dueDate: new Date("2026-12-24T09:00:00Z"),
      status: "COMPLETE",
    });
  });

  it("returns a new task and leaves its input unchanged, sharing no Date (NFR-03)", () => {
    const task = pending();

    const completed = completeTask(task);
    completed.dueDate?.setUTCFullYear(2000);

    expect(completed).not.toBe(task);
    expect(task).toEqual(pending());
  });

  it("keeps a null due date", () => {
    const task = createTask({ title: "No due", priority: "LOW" });

    expect(completeTask(task).dueDate).toBeNull();
  });

  it("rejects a task that is already COMPLETE with a ConflictError (D-02)", () => {
    const complete: Task = { ...pending(), status: "COMPLETE" };

    const error = thrownBy(() => completeTask(complete));

    expect(isConflictError(error)).toBe(true);
    expect(complete.status).toBe("COMPLETE");
  });
});
