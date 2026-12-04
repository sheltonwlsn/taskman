"use client";

import { createContext, use, type ReactNode } from "react";
import type { TagView } from "../tag-view";

const TagsContext = createContext<TagView[]>([]);

/**
 * Gives client components the tag list the server read (FR-06), so the Tags
 * section and every row's tag control share one read. `refresh()` after a write
 * re-renders the server parent, which passes the new list down.
 */
export function TagsProvider({ tags, children }: { tags: TagView[]; children: ReactNode }) {
  return <TagsContext value={tags}>{children}</TagsContext>;
}

/** The tags in creation order, as `listTags` returned them. */
export function useTags(): TagView[] {
  return use(TagsContext);
}
