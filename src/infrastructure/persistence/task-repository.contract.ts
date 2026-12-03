import { beforeEach, describe, expect, it } from "vitest";
import type { TaskRepository } from "@/application/task/task-repository";
import { createTask, type Task } from "@/domain/task/task";

/**
 * Behaviour every TaskRepository adapter must have. Run it against each
 * implementation (in-memory today, a database tomorrow): a new adapter is only
 * ready for cut-over when this suite passes against it unchanged.
 */
export function describeTaskRepositoryContract(
  name: string,
  makeRepository: () => TaskRepository | Promise<TaskRepository>,
) {
  describe(`TaskRepository contract: ${name}`, () => {
    let repo: TaskRepository;
    beforeEach(async () => {
      repo = await makeRepository();
    });

    const task = (id: string, ownerId: string, at: string): Task =>
      createTask({ id, ownerId, title: `Task ${id}`, now: new Date(at) });

    it("never returns another owner's tasks", async () => {
      await repo.save(task("a", "alice", "2026-01-01T00:00:00Z"));
      await repo.save(task("b", "bob", "2026-01-01T00:00:00Z"));

      expect((await repo.listByOwner("alice")).map((t) => t.id)).toEqual(["a"]);
      expect(await repo.findById("alice", "b")).toBeNull();
    });

    it("lists newest first, falling back to most recently saved on equal timestamps", async () => {
      await repo.save(task("old", "u", "2026-01-01T00:00:00Z"));
      await repo.save(task("same-1", "u", "2026-01-02T00:00:00Z"));
      await repo.save(task("same-2", "u", "2026-01-02T00:00:00Z"));

      expect((await repo.listByOwner("u")).map((t) => t.id)).toEqual(["same-2", "same-1", "old"]);
    });

    it("returns copies, so callers cannot mutate stored state", async () => {
      await repo.save(task("a", "u", "2026-01-01T00:00:00Z"));

      const loaded = (await repo.findById("u", "a")) as { title: string } | null;
      loaded!.title = "tampered";

      expect((await repo.findById("u", "a"))?.title).toBe("Task a");
    });

    it("save() with an existing id updates rather than duplicates", async () => {
      const original = task("a", "u", "2026-01-01T00:00:00Z");
      await repo.save(original);
      await repo.save({ ...original, title: "Renamed" });

      const all = await repo.listByOwner("u");
      expect(all).toHaveLength(1);
      expect(all[0].title).toBe("Renamed");
    });
  });
}
