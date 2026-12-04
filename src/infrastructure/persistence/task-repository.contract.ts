import { beforeEach, describe, expect, it } from "vitest";
import type { TaskRepository } from "@/application/task/task-repository";
import { ConflictError } from "@/domain/shared/errors";
import { createTask, type Priority } from "@/domain/task/task";

/**
 * Behaviour every TaskRepository adapter must have. Run it against each
 * implementation (in-memory today, a database tomorrow): a new adapter is only
 * ready for cut-over when this suite passes against it unchanged.
 */
export function describeTaskRepositoryContract(
  name: string,
  makeRepository: () => TaskRepository | Promise<TaskRepository>,
) {
  describe("FR-01 / NFR-02 / NFR-03: TaskRepository contract (" + name + ")", () => {
    let repo: TaskRepository;
    beforeEach(async () => {
      repo = await makeRepository();
    });

    const task = (title: string, priority: Priority = "MEDIUM", due?: string) =>
      createTask({ title, priority, dueDate: due ? new Date(due) : null });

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

      await expect(repo.insert(task("  BUY MILK ", "HIGH"))).rejects.toBeInstanceOf(ConflictError);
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
}
