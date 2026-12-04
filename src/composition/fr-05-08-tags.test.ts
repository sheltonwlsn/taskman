import { describe, expect, it } from "vitest";
import type { RequestContext } from "@/application/shared/request-context";
import { isConflictError, isNotFoundError, isValidationError } from "@/domain/shared/errors";
import { createTask, type Priority, type Task } from "@/domain/task/task";
import { InMemoryTagRepository } from "@/infrastructure/persistence/in-memory/in-memory-tag-repository";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";
import { buildContainer } from "./container";

/**
 * Wired-use-case tests (TD-10 C) for FR-05 to FR-08: the real in-memory
 * repositories, a fixed clock and a fixed id sequence. Errors are detected with
 * the `is*` guards, never class identity (ADR-008).
 */

const ctx: RequestContext = { actor: { id: "test" } };
const NOW = new Date("2026-12-04T12:00:00Z");

function setup() {
  const tasks = new InMemoryTaskRepository();
  const tags = new InMemoryTagRepository();
  let next = 0;
  const ids = { next: () => `tag-${++next}` };
  const container = buildContainer({ tasks, tags, clock: { now: () => new Date(NOW) }, ids });

  /** PENDING by default; COMPLETE fixtures are built directly (completeTask is PR-01's). */
  async function seed(
    title: string,
    { priority = "LOW", dueDate = null, status = "PENDING" }: { priority?: Priority; dueDate?: string | null; status?: Task["status"] } = {},
  ): Promise<void> {
    const task = createTask({ title, priority, dueDate: dueDate === null ? null : new Date(dueDate) });
    await tasks.insert({ ...task, status });
  }

  return { ...container, tasks, tags, seed };
}

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  return expect.unreachable("expected the call to reject");
}

describe("FR-05 / D-12 / D-13: createTag", () => {
  it("stores the tag with the id from the injected generator and a trimmed name", async () => {
    const app = setup();

    const tag = await app.createTag(ctx, { name: "  Urgent " });

    expect(tag).toEqual({ id: "tag-1", name: "Urgent" });
    expect(await app.tags.list()).toEqual([{ id: "tag-1", name: "Urgent" }]);
  });

  it("rejects a duplicate name ignoring case and whitespace, and leaves the original unchanged", async () => {
    const app = setup();
    await app.createTag(ctx, { name: "Urgent" });

    const error = await rejection(app.createTag(ctx, { name: "  URGENT " }));

    expect(isConflictError(error)).toBe(true);
    expect(await app.listTags(ctx)).toEqual([{ id: "tag-1", name: "Urgent" }]);
  });

  it("rejects a blank name as a validation error on `name`, storing nothing", async () => {
    const app = setup();

    const error = await rejection(app.createTag(ctx, { name: "   " }));

    expect(isValidationError(error) && error.fieldErrors).toEqual({ name: ["Name is required."] });
    expect(await app.listTags(ctx)).toEqual([]);
  });

  it("rejects an unknown field, storing nothing", async () => {
    const app = setup();

    const error = await rejection(app.createTag(ctx, { name: "Urgent", id: "mine" }));

    expect(isValidationError(error) && error.fieldErrors).toEqual({ id: ["Unknown field."] });
    expect(await app.listTags(ctx)).toEqual([]);
  });

  it("stores a 5,000-character name (no maximum length)", async () => {
    const app = setup();
    const name = "x".repeat(5_000);

    expect((await app.createTag(ctx, { name })).name).toBe(name);
    expect((await app.listTags(ctx))[0].name).toHaveLength(5_000);
  });
});

describe("FR-06 / NFR-03: listTags", () => {
  it("lists tags in creation order", async () => {
    const app = setup();
    for (const name of ["Work", "Home", "Admin"]) await app.createTag(ctx, { name });

    expect(await app.listTags(ctx)).toEqual([
      { id: "tag-1", name: "Work" },
      { id: "tag-2", name: "Home" },
      { id: "tag-3", name: "Admin" },
    ]);
  });

  it("returns copies: mutating the result changes nothing", async () => {
    const app = setup();
    await app.createTag(ctx, { name: "Work" });

    const listed = await app.listTags(ctx);
    (listed[0] as { name: string }).name = "Changed";
    listed.push({ id: "fake", name: "Fake" });

    expect(await app.listTags(ctx)).toEqual([{ id: "tag-1", name: "Work" }]);
  });
});

describe("FR-07 / D-01 / D-14 / OQ-06: tagTask", () => {
  it("links the tag to the task and returns the task", async () => {
    const app = setup();
    await app.seed("Buy milk", { priority: "HIGH" });
    const tag = await app.createTag(ctx, { name: "Errands" });

    const task = await app.tagTask(ctx, { tagId: tag.id, title: "Buy milk" });

    expect(task).toEqual({ title: "Buy milk", priority: "HIGH", dueDate: null, status: "PENDING" });
    expect(await app.tags.listLinkedTitles(tag.id)).toEqual(["Buy milk"]);
  });

  it("finds the task case-insensitively and links the title as stored", async () => {
    const app = setup();
    await app.seed("Buy milk");
    const tag = await app.createTag(ctx, { name: "Errands" });

    const task = await app.tagTask(ctx, { tagId: tag.id, title: "  BUY MILK " });

    expect(task.title).toBe("Buy milk");
    expect(await app.tags.listLinkedTitles(tag.id)).toEqual(["Buy milk"]);
  });

  it("tags a COMPLETE task (D-14)", async () => {
    const app = setup();
    await app.seed("Filed taxes", { status: "COMPLETE" });
    const tag = await app.createTag(ctx, { name: "Admin" });

    const task = await app.tagTask(ctx, { tagId: tag.id, title: "Filed taxes" });

    expect(task.status).toBe("COMPLETE");
    expect(await app.tags.listLinkedTitles(tag.id)).toEqual(["Filed taxes"]);
  });

  it("rejects an unknown tag with NotFoundError, storing no link", async () => {
    const app = setup();
    await app.seed("Buy milk");
    const tag = await app.createTag(ctx, { name: "Errands" });

    const error = await rejection(app.tagTask(ctx, { tagId: "no-such-tag", title: "Buy milk" }));

    expect(isNotFoundError(error)).toBe(true);
    expect(await app.tags.listLinkedTitles(tag.id)).toEqual([]);
  });

  it("rejects an unknown task with NotFoundError, storing no link", async () => {
    const app = setup();
    const tag = await app.createTag(ctx, { name: "Errands" });

    const error = await rejection(app.tagTask(ctx, { tagId: tag.id, title: "Nope" }));

    expect(isNotFoundError(error)).toBe(true);
    expect(await app.tags.listLinkedTitles(tag.id)).toEqual([]);
  });

  it("rejects tagging twice (any case) with ConflictError, changing nothing (OQ-06)", async () => {
    const app = setup();
    await app.seed("Buy milk");
    const tag = await app.createTag(ctx, { name: "Errands" });
    await app.tagTask(ctx, { tagId: tag.id, title: "Buy milk" });

    const error = await rejection(app.tagTask(ctx, { tagId: tag.id, title: "BUY MILK" }));

    expect(isConflictError(error)).toBe(true);
    expect(await app.tags.listLinkedTitles(tag.id)).toEqual(["Buy milk"]);
  });

  it("rejects a blank title as a ValidationError, not NotFoundError", async () => {
    const app = setup();
    const tag = await app.createTag(ctx, { name: "Errands" });

    const error = await rejection(app.tagTask(ctx, { tagId: tag.id, title: "  " }));

    expect(isValidationError(error) && error.fieldErrors).toEqual({ title: ["Title is required."] });
  });

  it("returns a copy: mutating the returned task changes nothing (NFR-03)", async () => {
    const app = setup();
    await app.seed("Pay rent", { dueDate: "2026-12-01T00:00:00Z" });
    const tag = await app.createTag(ctx, { name: "Home" });

    const task = await app.tagTask(ctx, { tagId: tag.id, title: "Pay rent" });
    task.dueDate?.setTime(0);

    expect((await app.listTasksByTag(ctx, { tagId: tag.id }))[0].dueDate).toEqual(new Date("2026-12-01T00:00:00Z"));
  });
});

describe("FR-08 / D-16 / OQ-07 / OQ-08 / NFR-03: listTasksByTag", () => {
  it("returns only tagged tasks, PENDING before COMPLETE, each group in D-04 order", async () => {
    const app = setup();
    const tag = await app.createTag(ctx, { name: "Project" });
    const other = await app.createTag(ctx, { name: "Other" });

    // Seeded in an order that differs from the expected result.
    await app.seed("done late", { status: "COMPLETE", dueDate: "2026-12-20T00:00:00Z" });
    await app.seed("pending no date", { priority: "HIGH" });
    await app.seed("done no date", { status: "COMPLETE" });
    await app.seed("pending b", { dueDate: "2026-12-10T00:00:00Z" });
    await app.seed("Pending A", { dueDate: "2026-12-10T00:00:00Z" });
    await app.seed("pending early", { priority: "LOW", dueDate: "2026-12-05T00:00:00Z" });
    await app.seed("done early", { status: "COMPLETE", dueDate: "2026-12-02T00:00:00Z" });
    await app.seed("untagged", { dueDate: "2026-12-01T00:00:00Z" });
    await app.seed("other tag only", { dueDate: "2026-12-01T00:00:00Z" });

    for (const title of ["done late", "pending no date", "done no date", "pending b", "Pending A", "pending early", "done early"]) {
      await app.tagTask(ctx, { tagId: tag.id, title });
    }
    await app.tagTask(ctx, { tagId: other.id, title: "other tag only" });

    const listed = await app.listTasksByTag(ctx, { tagId: tag.id });

    expect(listed.map((task) => [task.status, task.title])).toEqual([
      ["PENDING", "pending early"],
      ["PENDING", "Pending A"], // same due date: title tie-break on toTaskKey
      ["PENDING", "pending b"],
      ["PENDING", "pending no date"], // no due date last, whatever its priority
      ["COMPLETE", "done early"],
      ["COMPLETE", "done late"],
      ["COMPLETE", "done no date"],
    ]);
  });

  it("returns an empty list for a tag with no tasks", async () => {
    const app = setup();
    const tag = await app.createTag(ctx, { name: "Empty" });

    expect(await app.listTasksByTag(ctx, { tagId: tag.id })).toEqual([]);
  });

  it("rejects an unknown tag with NotFoundError (OQ-08)", async () => {
    const app = setup();

    expect(isNotFoundError(await rejection(app.listTasksByTag(ctx, { tagId: "no-such-tag" })))).toBe(true);
  });

  it("rejects a missing or unknown-field input with ValidationError", async () => {
    const app = setup();

    expect(isValidationError(await rejection(app.listTasksByTag(ctx, {})))).toBe(true);
    expect(isValidationError(await rejection(app.listTasksByTag(ctx, { tagId: "tag-1", extra: 1 })))).toBe(true);
  });

  it("returns copies: mutating the result and its dates changes nothing", async () => {
    const app = setup();
    const tag = await app.createTag(ctx, { name: "Home" });
    await app.seed("Pay rent", { dueDate: "2026-12-01T00:00:00Z" });
    await app.tagTask(ctx, { tagId: tag.id, title: "Pay rent" });

    const listed = await app.listTasksByTag(ctx, { tagId: tag.id });
    listed[0].dueDate?.setTime(0);
    listed.pop();

    expect(await app.listTasksByTag(ctx, { tagId: tag.id })).toEqual([
      { title: "Pay rent", priority: "LOW", dueDate: new Date("2026-12-01T00:00:00Z"), status: "PENDING" },
    ]);
    expect((await app.tasks.list())[0].dueDate).toEqual(new Date("2026-12-01T00:00:00Z"));
  });
});
