import { beforeEach, describe, expect, it } from "vitest";
import type { RequestContext } from "@/application/shared/request-context";
import { isConflictError, isNotFoundError, isValidationError } from "@/domain/shared/errors";
import { InMemoryTagRepository } from "@/infrastructure/persistence/in-memory/in-memory-tag-repository";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";
import { buildContainer, type Container } from "./container";

/**
 * Wired-use-case tests (TD-10): the real use case, the in-memory adapters, a
 * fixed clock and a fixed id generator. Errors are checked with the `is*`
 * guards, never class identity (ADR-008).
 */
const ctx: RequestContext = { actor: { id: "test-user" } };

let app: Container;
beforeEach(() => {
  app = buildContainer({
    tasks: new InMemoryTaskRepository(),
    tags: new InMemoryTagRepository(),
    clock: { now: () => new Date("2026-12-04T12:00:00Z") },
    ids: { next: () => "tag-1" },
  });
});

async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the promise to reject.");
}

async function seed() {
  await app.createTask(ctx, { title: "Buy milk", priority: "HIGH", dueDate: "2026-12-24T09:00:00Z" });
  await app.createTask(ctx, { title: "Walk the dog", priority: "LOW" });
}

const buyMilk = (status: "PENDING" | "COMPLETE") => ({
  title: "Buy milk",
  priority: "HIGH",
  dueDate: new Date("2026-12-24T09:00:00Z"),
  status,
});
const walkTheDog = { title: "Walk the dog", priority: "LOW", dueDate: null, status: "PENDING" };

describe("FR-02: completeTask", () => {
  it("sets the status to COMPLETE, persists it and returns the task", async () => {
    await seed();

    const completed = await app.completeTask(ctx, { title: "Buy milk" });

    expect(completed).toEqual(buyMilk("COMPLETE"));
    expect(await app.listTasks(ctx)).toEqual([buyMilk("COMPLETE"), walkTheDog]);
  });

  it("returns a copy, so mutating the result changes nothing (NFR-03)", async () => {
    await seed();

    const completed = (await app.completeTask(ctx, { title: "Buy milk" })) as { status: string; dueDate: Date };
    completed.status = "PENDING";
    completed.dueDate.setUTCFullYear(2000);

    expect(await app.listTasks(ctx)).toEqual([buyMilk("COMPLETE"), walkTheDog]);
  });
});

describe("FR-02 / D-01: completeTask looks the title up by task identity", () => {
  it("completing \"BUY MILK\" completes \"Buy milk\" and keeps its stored title", async () => {
    await seed();

    const completed = await app.completeTask(ctx, { title: "  BUY MILK " });

    expect(completed.title).toBe("Buy milk");
    expect(await app.listTasks(ctx)).toEqual([buyMilk("COMPLETE"), walkTheDog]);
  });
});

describe("FR-02 / NFR-02: completeTask rejects an unknown title", () => {
  it("raises NotFoundError and changes nothing", async () => {
    await seed();

    const error = await rejectionOf(app.completeTask(ctx, { title: "Buy bread" }));

    expect(isNotFoundError(error)).toBe(true);
    expect(await app.listTasks(ctx)).toEqual([buyMilk("PENDING"), walkTheDog]);
  });
});

describe("FR-02 / D-02: completeTask rejects a task that is already COMPLETE", () => {
  it("raises ConflictError and changes nothing", async () => {
    await seed();
    await app.completeTask(ctx, { title: "Buy milk" });

    const error = await rejectionOf(app.completeTask(ctx, { title: "buy milk" }));

    expect(isConflictError(error)).toBe(true);
    expect(await app.listTasks(ctx)).toEqual([buyMilk("COMPLETE"), walkTheDog]);
  });
});

describe("FR-02 / NFR-02: completeTask input", () => {
  it.each([
    ["a missing title", {}],
    ["a blank title", { title: "" }],
    ["a whitespace-only title", { title: "   " }],
    ["a non-string title", { title: 7 }],
  ])("rejects %s as a ValidationError on title, and changes nothing", async (_, input) => {
    await seed();

    const error = await rejectionOf(app.completeTask(ctx, input));

    expect(isValidationError(error)).toBe(true);
    expect(isValidationError(error) && Object.keys(error.fieldErrors)).toEqual(["title"]);
    expect(await app.listTasks(ctx)).toEqual([buyMilk("PENDING"), walkTheDog]);
  });

  it("rejects an unknown field, reported under its own name, and changes nothing", async () => {
    await seed();

    const error = await rejectionOf(app.completeTask(ctx, { title: "Buy milk", status: "COMPLETE" }));

    expect(isValidationError(error) && error.fieldErrors).toEqual({ status: ["Unknown field."] });
    expect(await app.listTasks(ctx)).toEqual([buyMilk("PENDING"), walkTheDog]);
  });
});
