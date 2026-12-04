import type { Tag } from "@/domain/tag/tag";

/**
 * What the UI and HTTP API see of a tag: `{ id, name }` (openapi `Tag`). Plain
 * JSON, and a separate type so domain changes don't automatically become API
 * changes (like TaskView).
 */
export interface TagView {
  id: string;
  name: string;
}

export function toTagView(tag: Tag): TagView {
  return { id: tag.id, name: tag.name };
}
