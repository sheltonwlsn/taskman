import { beforeEach, describe, expect, it } from "vitest";
import type { TaskRepository } from "@/application/task/task-repository";
import { isConflictError, isDomainError, isNotFoundError } from "@/domain/shared/errors";
import { createTask, type Priority, type Task } from "@/domain/task/task";

/**
 * Behaviour every TaskRepository adapter must have. Run it against each
 * implementation (in-memory today, a database tomorrow): a new adapter is only
 * ready for cut-over when this suite passes against it unchanged.
 *
 * Errors are detected with the `is*` guards, never by class identity (ADR-008).
 */
export function describeTaskRepositoryContract(
  name: string,
  makeRepository: () => TaskRepository | Promise<TaskRepository>,
) {
  let repo: TaskRepository;
  beforeEach(async () => {
    repo = await makeRepository();
  });

  const task = (title: string, priority: Priority = "MEDIUM", due?: string) =>
    createTask({ title, priority, dueDate: due ? new Date(due) : null });

  const completed = (current: Task): Task => ({ ...current, status: "COMPLETE" });

  async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
    try {
      await promise;
    } catch (error) {
      return error;
    }
    throw new Error("Expected the promise to reject.");
  }

  describe("FR-01 / NFR-02 / NFR-03: TaskRepository contract (" + name + ")", () => {
    it("round-trips every attribute, including a null due date", async () => {
      await repo.insert(task("With due", "HIGH", "2026-12-24T09:00:00Z"));
      await repo.insert(task("Without due", "LOW"));

      expect(await repo.list()).toEqual([
        { title: "With due", priority: "HIGH", dueDate: new Date("2026-12-24T09:00:00Z"), status: "PENDING" },
        { title: "Without due", priority: "LOW", dueDate: null, status: "PENDING" },
      ]);
    });

    it("rejects a duplicate title by task identity and leaves the original unchanged (FR-01, NFR-02)", async () => {
      await repo.insert(task("Buy milk", "LOW"));

      expect(isConflictError(await rejectionOf(repo.insert(task("  BUY MILK ", "HIGH"))))).toBe(true);
      expect(await repo.list()).toEqual([task("Buy milk", "LOW")]);
    });

    it("returns copies, so callers cannot mutate stored state (NFR-03)", async () => {
      await repo.insert(task("Original", "LOW", "2026-12-24T09:00:00Z"));

      const [loaded] = (await repo.list()) as Array<{ title: string; dueDate: Date }>;
      loaded.title = "tampered";
      loaded.dueDate.setUTCFullYear(2000);
      (await repo.list()).pop();

      expect(await repo.list()).toEqual([task("Original", "LOW", "2026-12-24T09:00:00Z")]);
    });

    it("lists in insertion order", async () => {
      for (const title of ["b", "a", "c"]) await repo.insert(task(title));

      expect((await repo.list()).map((t) => t.title)).toEqual(["b", "a", "c"]);
    });
  });

  describe("FR-02 / TD-03 / D-01 / NFR-03: TaskRepository.update contract (" + name + ")", () => {
    it("applies the change, stores it and returns the updated task", async () => {
      await repo.insert(task("Buy milk", "HIGH", "2026-12-24T09:00:00Z"));

      const updated = await repo.update("Buy milk", completed);

      const expected = { title: "Buy milk", priority: "HIGH", dueDate: new Date("2026-12-24T09:00:00Z"), status: "COMPLETE" };
      expect(updated).toEqual(expected);
      expect(await repo.list()).toEqual([expected]);
    });

    it("finds the task by task identity, so case and whitespace variants match (D-01)", async () => {
      await repo.insert(task("Buy milk", "LOW"));

      const updated = await repo.update("  BUY MILK ", completed);

      expect(updated.title).toBe("Buy milk");
      expect(await repo.list()).toEqual([{ ...task("Buy milk", "LOW"), status: "COMPLETE" }]);
    });

    it("keeps the task's place in insertion order", async () => {
      for (const title of ["b", "a", "c"]) await repo.insert(task(title));

      await repo.update("a", completed);

      expect((await repo.list()).map((t) => t.title)).toEqual(["b", "a", "c"]);
    });

    it("rejects an unknown title with NotFoundError, without calling change, and changes nothing (NFR-02)", async () => {
      await repo.insert(task("Buy milk", "LOW"));
      let called = false;

      const error = await rejectionOf(
        repo.update("Buy bread", (current) => {
          called = true;
          return completed(current);
        }),
      );

      expect(isNotFoundError(error)).toBe(true);
      expect(called).toBe(false);
      expect(await repo.list()).toEqual([task("Buy milk", "LOW")]);
    });

    it("propagates an error thrown by change and writes nothing, even if change mutated its argument (atomic)", async () => {
      await repo.insert(task("Buy milk", "LOW", "2026-12-24T09:00:00Z"));
      const failure = new Error("rule violated");

      const error = await rejectionOf(
        repo.update("Buy milk", (current) => {
          (current as { status: string }).status = "COMPLETE";
          current.dueDate?.setUTCFullYear(2000);
          throw failure;
        }),
      );

      expect(error).toBe(failure);
      expect(await repo.list()).toEqual([task("Buy milk", "LOW", "2026-12-24T09:00:00Z")]);
    });

    it("rejects a change to the task's identity with a plain Error and changes nothing", async () => {
      await repo.insert(task("Buy milk", "LOW"));

      const error = await rejectionOf(repo.update("Buy milk", (current) => ({ ...current, title: "Buy bread" })));

      expect(error).toMatchObject({ message: expect.any(String) });
      expect(isDomainError(error)).toBe(false);
      expect(await repo.list()).toEqual([task("Buy milk", "LOW")]);
    });

    it("allows a change that keeps the same identity", async () => {
      await repo.insert(task("Buy milk", "LOW"));

      const updated = await repo.update("Buy milk", (current) => ({ ...completed(current), title: "Buy milk" }));

      expect(updated.status).toBe("COMPLETE");
    });

    it("returns a copy, so mutating the result cannot change stored state (NFR-03)", async () => {
      await repo.insert(task("Buy milk", "LOW", "2026-12-24T09:00:00Z"));

      const updated = (await repo.update("Buy milk", completed)) as { status: string; dueDate: Date };
      updated.status = "PENDING";
      updated.dueDate.setUTCFullYear(2000);

      expect(await repo.list()).toEqual([{ ...task("Buy milk", "LOW", "2026-12-24T09:00:00Z"), status: "COMPLETE" }]);
    });

    it("stores a copy of what change returned, so the caller cannot mutate it afterwards (NFR-03)", async () => {
      await repo.insert(task("Buy milk", "LOW", "2026-12-24T09:00:00Z"));
      let returned: Task | undefined;

      await repo.update("Buy milk", (current) => (returned = completed(current)));
      returned?.dueDate?.setUTCFullYear(2000);
      (returned as { status: string }).status = "PENDING";

      expect(await repo.list()).toEqual([{ ...task("Buy milk", "LOW", "2026-12-24T09:00:00Z"), status: "COMPLETE" }]);
    });
  });
}
