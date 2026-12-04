import { beforeEach, describe, expect, it } from "vitest";
import type { Clock, IdGenerator } from "@/application/shared/ports";
import type { RequestContext } from "@/application/shared/request-context";
import { isValidationError } from "@/domain/shared/errors";
import { createTask, type NewTaskProps, type Task } from "@/domain/task/task";
import { InMemoryTagRepository } from "@/infrastructure/persistence/in-memory/in-memory-tag-repository";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";
import { buildContainer, type Container } from "./container";

/** Wired-use-case tests (TD-10 C): the real in-memory adapters, a fixed clock and a fixed id sequence. */
const ctx: RequestContext = { actor: { id: "test" } };
const fixedClock: Clock = { now: () => new Date("2026-12-04T12:00:00.000Z") };
const fixedIds = (): IdGenerator => {
  let n = 0;
  return { next: () => `id-${++n}` };
};

let tasks: InMemoryTaskRepository;
let container: Container;

beforeEach(() => {
  tasks = new InMemoryTaskRepository();
  container = buildContainer({ tasks, clock: fixedClock, tags: new InMemoryTagRepository(), ids: fixedIds() });
});

const pending = (props: NewTaskProps): Task => createTask(props);
/** COMPLETE fixtures are built directly: completeTask doesn't exist until FR-02 (roadmap PR-02 card). */
const complete = (props: NewTaskProps): Task => ({ ...createTask(props), status: "COMPLETE" });

async function seed(...fixtures: Task[]) {
  for (const task of fixtures) await tasks.insert(task);
}

const titles = (result: Task[]) => result.map((task) => task.title);

/** Catches the error a call rejects with, so it can be checked with the `is*` guards (ADR-008). */
async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the call to reject.");
}

describe("FR-03: listTasksByPriority returns only PENDING tasks of that priority", () => {
  it("excludes COMPLETE tasks and tasks of any other priority", async () => {
    await seed(
      pending({ title: "High pending", priority: "HIGH" }),
      complete({ title: "High complete", priority: "HIGH" }),
      pending({ title: "Medium pending", priority: "MEDIUM" }),
      complete({ title: "Medium complete", priority: "MEDIUM" }),
      pending({ title: "Low pending", priority: "LOW" }),
      pending({ title: "High pending 2", priority: "HIGH", dueDate: new Date("2030-01-01T00:00:00Z") }),
    );

    expect(titles(await container.listTasksByPriority(ctx, { priority: "HIGH" }))).toEqual([
      "High pending 2",
      "High pending",
    ]);
    expect(titles(await container.listTasksByPriority(ctx, { priority: "MEDIUM" }))).toEqual(["Medium pending"]);
    expect(titles(await container.listTasksByPriority(ctx, { priority: "LOW" }))).toEqual(["Low pending"]);
  });

  it("returns an empty list when nothing matches", async () => {
    await seed(complete({ title: "Done", priority: "LOW" }), pending({ title: "Other", priority: "HIGH" }));

    expect(await container.listTasksByPriority(ctx, { priority: "LOW" })).toEqual([]);
  });
});

describe("FR-03 / D-04 / TD-02: listTasksByPriority ordering", () => {
  it("sorts by due date earliest first, no due date last, then title", async () => {
    // Inserted out of order, so insertion order can't pass the test by accident.
    await seed(
      pending({ title: "No date b", priority: "MEDIUM" }),
      pending({ title: "Later", priority: "MEDIUM", dueDate: new Date("2031-06-01T00:00:00Z") }),
      pending({ title: "No date A", priority: "MEDIUM" }),
      pending({ title: "Same time b", priority: "MEDIUM", dueDate: new Date("2030-01-01T00:00:00Z") }),
      pending({ title: "Earliest", priority: "MEDIUM", dueDate: new Date("2000-01-01T00:00:00Z") }),
      pending({ title: "same time A", priority: "MEDIUM", dueDate: new Date("2030-01-01T00:00:00Z") }),
    );

    expect(titles(await container.listTasksByPriority(ctx, { priority: "MEDIUM" }))).toEqual([
      "Earliest",
      "same time A",
      "Same time b",
      "Later",
      "No date A",
      "No date b",
    ]);
  });

  it("breaks title ties ignoring case, by code unit of toTaskKey (pinned for the current D-01 rule)", async () => {
    // Raw code-unit order would put "Banana" (B = 66) before "apple" (a = 97); toTaskKey makes it apple, banana.
    // "Zebra" before "Ångström": code-unit order, not locale order (TD-02).
    await seed(
      pending({ title: "Ångström", priority: "LOW" }),
      pending({ title: "Banana", priority: "LOW" }),
      pending({ title: "Zebra", priority: "LOW" }),
      pending({ title: "apple", priority: "LOW" }),
    );

    expect(titles(await container.listTasksByPriority(ctx, { priority: "LOW" }))).toEqual([
      "apple",
      "Banana",
      "Zebra",
      "Ångström",
    ]);
  });
});

describe("FR-03 / D-05 / NFR-02: listTasksByPriority input", () => {
  it.each([
    ["lowercase", "high"],
    ["mixed case", "High"],
    ["unknown value", "URGENT"],
    ["empty", ""],
    ["not a string", 1],
    ["missing", undefined],
  ])("rejects a %s priority with a message naming HIGH, MEDIUM and LOW", async (_, priority) => {
    const error = await rejectionOf(container.listTasksByPriority(ctx, { priority }));

    expect(isValidationError(error)).toBe(true);
    if (!isValidationError(error)) return;
    expect(error.fieldErrors.priority).toEqual(["Priority must be one of HIGH, MEDIUM, LOW."]);
  });

  it("rejects an unknown field, keyed by its name", async () => {
    const error = await rejectionOf(container.listTasksByPriority(ctx, { priority: "HIGH", status: "PENDING" }));

    expect(isValidationError(error)).toBe(true);
    if (!isValidationError(error)) return;
    expect(error.fieldErrors).toEqual({ status: ["Unknown field."] });
  });
});

describe("FR-03 / NFR-03: listTasksByPriority returns a copy", () => {
  it("mutating the result, its tasks or their dates changes nothing stored", async () => {
    const due = new Date("2030-01-01T00:00:00Z");
    await seed(
      pending({ title: "Keep me", priority: "HIGH", dueDate: due }),
      pending({ title: "Keep me too", priority: "HIGH" }),
    );

    const first = await container.listTasksByPriority(ctx, { priority: "HIGH" });
    first[0].dueDate?.setTime(0);
    (first[0] as { title: string }).title = "Changed";
    (first[1] as { status: string }).status = "COMPLETE";
    first.reverse();
    first.push(pending({ title: "Injected", priority: "HIGH" }));

    const second = await container.listTasksByPriority(ctx, { priority: "HIGH" });
    expect(second).not.toBe(first);
    expect(second).toEqual([
      { title: "Keep me", priority: "HIGH", dueDate: due, status: "PENDING" },
      { title: "Keep me too", priority: "HIGH", dueDate: null, status: "PENDING" },
    ]);
    expect(await tasks.list()).toHaveLength(2);
  });
});
