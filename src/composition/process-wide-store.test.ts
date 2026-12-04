import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RequestContext } from "@/application/shared/request-context";
import type { TagRepository } from "@/application/tag/tag-repository";
import type { TaskRepository } from "@/application/task/task-repository";
import { createTask } from "@/domain/task/task";
import { InMemoryTaskRepository } from "@/infrastructure/persistence/in-memory/in-memory-task-repository";

/**
 * Wired test (TD-10) of the process-wide store upgrade (TECH-SPEC §14.7): a
 * `globalThis.__taskManagerRepos` created before tags existed (a `pnpm dev`
 * session hot-reloaded across PR-00d) gains a working `tags` member and keeps
 * its tasks. Drives `getContainer()`, the path the app uses.
 */

const ctx: RequestContext = { actor: { id: "test" } };

interface Store {
  tasks?: TaskRepository;
  tags?: TagRepository;
}
const processWide = globalThis as unknown as { __taskManagerRepos?: Store };

describe("TD-10 / §14.7: process-wide store upgrade", () => {
  let previous: Store | undefined;

  beforeEach(() => {
    previous = processWide.__taskManagerRepos;
    vi.resetModules(); // a fresh `container` memo for each test
  });

  afterEach(() => {
    if (previous === undefined) delete processWide.__taskManagerRepos;
    else processWide.__taskManagerRepos = previous;
  });

  it("adds a working tags repository to a store seeded with only tasks and keeps its tasks", async () => {
    const tasks = new InMemoryTaskRepository();
    await tasks.insert(createTask({ title: "Seeded before tags", priority: "HIGH" }));
    const store: Store = { tasks };
    processWide.__taskManagerRepos = store;

    const { getContainer } = await import("./container");
    const app = getContainer();

    expect(processWide.__taskManagerRepos).toBe(store); // upgraded in place, not replaced
    expect(store.tasks).toBe(tasks);
    expect(store.tags).toBeDefined();
    expect((await app.listTasks(ctx)).map((task) => task.title)).toEqual(["Seeded before tags"]);

    const tag = await app.createTag(ctx, { name: "Upgrade" });
    await app.tagTask(ctx, { tagId: tag.id, title: "Seeded before tags" });

    expect(await app.listTags(ctx)).toEqual([tag]);
    expect((await app.listTasksByTag(ctx, { tagId: tag.id })).map((task) => task.title)).toEqual([
      "Seeded before tags",
    ]);
  });
});
