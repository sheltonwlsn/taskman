import { z } from "zod";
import { createTag, type Tag } from "@/domain/tag/tag";
import type { IdGenerator } from "../shared/ports";
import type { RequestContext } from "../shared/request-context";
import { parseInput } from "../shared/parse-input";
import type { TagRepository } from "./tag-repository";

/**
 * Shape of the input (FR-05). Trimming and the blank check live in the domain
 * (`createTag`, D-12); name uniqueness is enforced atomically by the repository.
 * Strict: unknown fields are rejected (NFR-02).
 */
export const createTagInput = z.strictObject({
  name: z.string({ error: "Name is required." }),
});
export type CreateTagInput = z.input<typeof createTagInput>;

export interface CreateTagDeps {
  tags: TagRepository;
  ids: IdGenerator;
}

/** FR-05: creates a tag with a system-generated id (TD-14). No maximum name length (D-13). */
export function makeCreateTag({ tags, ids }: CreateTagDeps) {
  return async function createTagUseCase(_ctx: RequestContext, input: unknown): Promise<Tag> {
    const { name } = parseInput(createTagInput, input);
    const tag = createTag({ id: ids.next(), name });

    await tags.insert(tag); // rejects with ConflictError on a duplicate name ignoring case (D-12)
    return tag;
  };
}

export type CreateTag = ReturnType<typeof makeCreateTag>;
