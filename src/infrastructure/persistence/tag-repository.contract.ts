import { beforeEach, describe, expect, it } from "vitest";
import type { TagRepository } from "@/application/tag/tag-repository";
import { isConflictError, isDomainError, isNotFoundError } from "@/domain/shared/errors";
import { createTag } from "@/domain/tag/tag";

/**
 * Behaviour every TagRepository adapter must have (TECH-SPEC §14.2, TD-13).
 * Run it against each implementation: a new adapter is only ready for cut-over
 * when this suite passes against it unchanged.
 *
 * Errors are detected with the `is*` guards, never by class identity (ADR-008).
 */
export function describeTagRepositoryContract(
  name: string,
  makeRepository: () => TagRepository | Promise<TagRepository>,
) {
  describe("FR-05 / FR-06 / FR-07 / FR-08 / NFR-03: TagRepository contract (" + name + ")", () => {
    let repo: TagRepository;
    beforeEach(async () => {
      repo = await makeRepository();
    });

    const tag = (id: string, tagName: string) => createTag({ id, name: tagName });

    async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
      try {
        await promise;
      } catch (error) {
        return error;
      }
      throw new Error("Expected the promise to reject.");
    }

    describe("tags", () => {
      it("round-trips a tag", async () => {
        await repo.insert(tag("t1", "Urgent"));

        expect(await repo.list()).toEqual([{ id: "t1", name: "Urgent" }]);
        expect(await repo.findById("t1")).toEqual({ id: "t1", name: "Urgent" });
      });

      it("rejects a name that matches an existing one ignoring case and whitespace, and the stored tag is unchanged (FR-05, D-12)", async () => {
        await repo.insert(tag("t1", "Urgent"));

        expect(isConflictError(await rejectionOf(repo.insert(tag("t2", "  URGENT "))))).toBe(true);
        expect(await repo.list()).toEqual([{ id: "t1", name: "Urgent" }]);
        expect(await repo.findById("t2")).toBeNull();
      });

      it("rejects an id that already exists with a plain Error and changes nothing", async () => {
        await repo.insert(tag("t1", "Urgent"));

        const error = await rejectionOf(repo.insert(tag("t1", "Later")));

        expect(error).toMatchObject({ message: expect.any(String) });
        expect(isDomainError(error)).toBe(false);
        expect(await repo.list()).toEqual([{ id: "t1", name: "Urgent" }]);
      });

      it("lists in creation order (FR-06)", async () => {
        for (const [id, tagName] of [["t2", "b"], ["t1", "a"], ["t3", "c"]]) await repo.insert(tag(id, tagName));

        expect((await repo.list()).map((t) => t.id)).toEqual(["t2", "t1", "t3"]);
      });

      it("list returns copies, so callers cannot mutate stored state (NFR-03)", async () => {
        await repo.insert(tag("t1", "Urgent"));

        const listed = (await repo.list()) as Array<{ name: string }>;
        listed[0].name = "tampered";
        listed.pop();

        expect(await repo.list()).toEqual([{ id: "t1", name: "Urgent" }]);
      });

      it("insert stores a copy, so the caller's object cannot change stored state (NFR-03)", async () => {
        const original = tag("t1", "Urgent");
        await repo.insert(original);
        (original as { name: string }).name = "tampered";

        expect(await repo.findById("t1")).toEqual({ id: "t1", name: "Urgent" });
      });

      it("findById returns a copy (NFR-03)", async () => {
        await repo.insert(tag("t1", "Urgent"));

        const found = (await repo.findById("t1")) as { name: string };
        found.name = "tampered";

        expect(await repo.findById("t1")).toEqual({ id: "t1", name: "Urgent" });
      });

      it("findById returns null for an unknown id", async () => {
        await repo.insert(tag("t1", "Urgent"));

        expect(await repo.findById("nope")).toBeNull();
      });
    });

    describe("links", () => {
      beforeEach(async () => {
        await repo.insert(tag("t1", "Urgent"));
        await repo.insert(tag("t2", "Later"));
      });

      it("link on an unknown tag raises NotFoundError and stores nothing (FR-07)", async () => {
        expect(isNotFoundError(await rejectionOf(repo.link("nope", "Buy milk")))).toBe(true);

        expect(isNotFoundError(await rejectionOf(repo.listLinkedTitles("nope")))).toBe(true);
        expect(await repo.listLinkedTitles("t1")).toEqual([]);
        expect(await repo.listLinkedTitles("t2")).toEqual([]);
      });

      it("rejects a case-variant title already linked to the tag: identity goes through toTaskKey (FR-07, OQ-06)", async () => {
        await repo.link("t1", "Buy milk");

        expect(isConflictError(await rejectionOf(repo.link("t1", "  BUY MILK ")))).toBe(true);
        expect(await repo.listLinkedTitles("t1")).toEqual(["Buy milk"]);
      });

      it("links the same task to different tags independently", async () => {
        await repo.link("t1", "Buy milk");
        await repo.link("t2", "Buy milk");

        expect(await repo.listLinkedTitles("t1")).toEqual(["Buy milk"]);
        expect(await repo.listLinkedTitles("t2")).toEqual(["Buy milk"]);
      });

      it("listLinkedTitles raises NotFoundError for an unknown tag (FR-08)", async () => {
        expect(isNotFoundError(await rejectionOf(repo.listLinkedTitles("nope")))).toBe(true);
      });

      it("listLinkedTitles returns titles as stored, in link order, only for that tag (FR-08)", async () => {
        await repo.link("t1", "Walk dog");
        await repo.link("t2", "Pay rent");
        await repo.link("t1", "Buy milk");

        expect(await repo.listLinkedTitles("t1")).toEqual(["Walk dog", "Buy milk"]);
        expect(await repo.listLinkedTitles("t2")).toEqual(["Pay rent"]);
      });

      it("listLinkedTitles returns a new array; changing it changes nothing (NFR-03)", async () => {
        await repo.link("t1", "Buy milk");

        const titles = await repo.listLinkedTitles("t1");
        titles.push("Injected");
        titles[0] = "tampered";

        expect(await repo.listLinkedTitles("t1")).toEqual(["Buy milk"]);
      });
    });
  });
}
