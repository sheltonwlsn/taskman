import { describe, expect, it } from "vitest";
import type { Clock, IdGenerator } from "@/application/shared/ports";
import type { RequestContext } from "@/application/shared/request-context";
import { createTask, type Priority, type Task } from "@/domain/task/task";
import { InMemoryTagRepository } from "@/infrastructure/persistence/in-memory/in-memory-tag-repository";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";
import { buildContainer } from "./container";

/**
 * Wired-use-case tests for FR-04 (TD-10 C): the real in-memory adapters and a
 * FIXED clock. Every expectation is computed against NOW, never the real time.
 */
const NOW = new Date("2026-06-15T12:00:00.000Z");
const ctx: RequestContext = { actor: { id: "test-user" } };

const at = (iso: string) => new Date(iso);
const msBefore = (ms: number) => new Date(NOW.getTime() - ms);

/** A fixed clock that counts its reads, so "read once per call" can be checked. */
function fixedClock(now: Date = NOW): Clock & { reads: number } {
  return {
    reads: 0,
    now() {
      this.reads += 1;
      return new Date(now.getTime());
    },
  };
}

const fixedIds: IdGenerator = { next: () => "tag-1" };

function setup(clock: Clock = fixedClock()) {
  const tasks = new InMemoryTaskRepository();
  const container = buildContainer({ tasks, clock, tags: new InMemoryTagRepository(), ids: fixedIds });
  const add = (title: string, priority: Priority, dueDate: Date | null) =>
    tasks.insert(createTask({ title, priority, dueDate }));
  /** COMPLETE fixtures are built directly: completeTask isn't this slice's (roadmap PR-03). */
  const addComplete = (title: string, priority: Priority, dueDate: Date | null) =>
    tasks.insert({ ...createTask({ title, priority, dueDate }), status: "COMPLETE" });
  return { tasks, container, add, addComplete };
}

const titles = (tasks: Task[]) => tasks.map((task) => task.title);

describe("FR-04 / D-03: overdue means strictly before the injected now", () => {
  it("excludes a task due exactly now and one due later; includes one due 1 ms before", async () => {
    const { container, add } = setup();
    await add("Due exactly now", "HIGH", new Date(NOW.getTime()));
    await add("Due 1 ms before", "HIGH", msBefore(1));
    await add("Due 1 ms after", "HIGH", new Date(NOW.getTime() + 1));

    expect(titles(await container.getOverdueTasks(ctx))).toEqual(["Due 1 ms before"]);
  });

  it("returns an empty list when nothing is overdue", async () => {
    const { container, add } = setup();
    await add("Future", "LOW", at("2100-01-01T00:00:00Z"));

    expect(await container.getOverdueTasks(ctx)).toEqual([]);
  });
});

describe("FR-04: tasks with no due date and COMPLETE tasks are never returned", () => {
  it("returns only the PENDING task that has a past due date", async () => {
    const { container, add, addComplete } = setup();
    await add("No due date", "HIGH", null);
    await addComplete("Complete and past due", "HIGH", at("2000-01-01T00:00:00Z"));
    await add("Pending and past due", "LOW", at("2000-01-01T00:00:00Z"));

    expect(titles(await container.getOverdueTasks(ctx))).toEqual(["Pending and past due"]);
  });
});

describe("FR-04 / NFR-04: sorted by severity, HIGH then MEDIUM then LOW", () => {
  it("puts MEDIUM before LOW, which alphabetical order would get wrong, whatever the due dates", async () => {
    const { container, add } = setup();
    // Inserted LOW first, and due dates run the opposite way, so neither
    // insertion order nor due date can produce the expected order.
    await add("Low task", "LOW", at("2026-06-01T00:00:00Z"));
    await add("High task", "HIGH", at("2026-06-03T00:00:00Z"));
    await add("Medium task", "MEDIUM", at("2026-06-02T00:00:00Z"));

    expect(titles(await container.getOverdueTasks(ctx))).toEqual(["High task", "Medium task", "Low task"]);
  });
});

describe("FR-04 / D-04: within a priority, earliest due date first", () => {
  it("orders same-priority tasks by due date ascending", async () => {
    const { container, add } = setup();
    await add("Later", "MEDIUM", at("2026-06-10T00:00:00Z"));
    await add("Earliest", "MEDIUM", at("2000-01-01T00:00:00Z"));
    await add("Middle", "MEDIUM", at("2026-01-01T00:00:00Z"));

    expect(titles(await container.getOverdueTasks(ctx))).toEqual(["Earliest", "Middle", "Later"]);
  });
});

describe("FR-04 / D-10 / OQ-03: same priority and due date ties break by title A to Z, ignoring case", () => {
  it("orders by toTaskKey, so 'apple' comes before 'Banana' (raw code units would not)", async () => {
    const { container, add } = setup();
    const due = at("2026-06-01T00:00:00Z");
    await add("cherry", "HIGH", due);
    await add("Banana", "HIGH", due);
    await add("apple", "HIGH", due);

    expect(titles(await container.getOverdueTasks(ctx))).toEqual(["apple", "Banana", "cherry"]);
  });
});

describe("FR-04 / NFR-01: the current time comes from the injected clock, read once per call", () => {
  it("decides overdue against the clock's time, not the real time", async () => {
    const before = setup(fixedClock(at("1999-12-31T23:59:59.999Z")));
    const after = setup(fixedClock(at("2000-01-01T00:00:00.001Z")));
    for (const { add } of [before, after]) await add("Turn of the century", "HIGH", at("2000-01-01T00:00:00Z"));

    expect(await before.container.getOverdueTasks(ctx)).toEqual([]);
    expect(titles(await after.container.getOverdueTasks(ctx))).toEqual(["Turn of the century"]);
  });

  it("reads the clock exactly once per call, however many tasks there are", async () => {
    const clock = fixedClock();
    const { container, add } = setup(clock);
    await add("One", "HIGH", msBefore(1));
    await add("Two", "LOW", msBefore(2));
    await add("Three", "MEDIUM", null);

    await container.getOverdueTasks(ctx);
    expect(clock.reads).toBe(1);
    await container.getOverdueTasks(ctx);
    expect(clock.reads).toBe(2);
  });
});

describe("FR-04 / NFR-03: the result is a copy", () => {
  it("mutating the returned array, a task or its Date changes nothing stored", async () => {
    const { container, add } = setup();
    await add("Copy check", "HIGH", at("2000-01-01T00:00:00Z"));
    await add("Second", "LOW", at("2000-01-01T00:00:00Z"));
    const expected = await container.getOverdueTasks(ctx);

    const result = await container.getOverdueTasks(ctx);
    expect(result).not.toBe(expected);
    result[0].dueDate!.setTime(at("2100-01-01T00:00:00Z").getTime());
    (result[0] as { title: string }).title = "Renamed";
    (result[0] as { status: string }).status = "COMPLETE";
    result.reverse();
    result.push({ ...result[0], title: "Injected" });

    expect(await container.getOverdueTasks(ctx)).toEqual(expected);
  });
});
