import type { Tag } from "@/domain/tag/tag";
import type { RequestContext } from "../shared/request-context";
import type { TagRepository } from "./tag-repository";

export interface ListTagsDeps {
  tags: TagRepository;
}

/** FR-06: every tag, in creation order, as copies in a new array (NFR-03). Tags are never filtered (D-17). */
export function makeListTags({ tags }: ListTagsDeps) {
  return async function listTagsUseCase(_ctx: RequestContext): Promise<Tag[]> {
    return [...(await tags.list())];
  };
}

export type ListTags = ReturnType<typeof makeListTags>;
