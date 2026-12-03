import { describe, expect, it } from "vitest";
import { ValidationError } from "../shared/errors";
import { TASK_TITLE_MAX_LENGTH, createTask } from "./task";

const base = { id: "t1", ownerId: "u1", now: new Date("2026-01-01T00:00:00Z") };

describe("createTask", () => {
  it("trims the title and starts as todo", () => {
    const task = createTask({ ...base, title: "  Ship it  " });

    expect(task).toMatchObject({ title: "Ship it", status: "todo" });
    expect(task.updatedAt).toEqual(task.createdAt);
  });

  it.each(["", "   ", "\n\t"])("rejects a blank title (%j)", (title) => {
    expect(() => createTask({ ...base, title })).toThrow(ValidationError);
  });

  it("enforces the max length after trimming, not before", () => {
    const atLimit = "a".repeat(TASK_TITLE_MAX_LENGTH);

    expect(createTask({ ...base, title: `  ${atLimit}  ` }).title).toBe(atLimit);
    expect(() => createTask({ ...base, title: `${atLimit}a` })).toThrow(ValidationError);
  });
});
