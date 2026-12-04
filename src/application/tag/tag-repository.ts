import type { Tag } from "@/domain/tag/tag";

/**
 * Persistence port for tags and their links to tasks (TECH-SPEC §14.2, TD-13 C).
 * Behaviour is pinned by infrastructure/persistence/tag-repository.contract.ts.
 *
 * Links live outside both Tag and Task (D-12), so the Task keeps its four
 * attributes. A link stores the tag id and the task's title as stored, and is
 * identified by `(tagId, toTaskKey(title))`; no derived key is stored. Links only
 * come into being through a tag (D-17), so this one port covers both records.
 * Split it if links ever get a lifecycle of their own (for example untagging).
 *
 * Rules for every implementation:
 * - Tag name identity is `toTagKey(name)`; link identity compares titles with
 *   `toTaskKey`. Never compare raw names or titles.
 * - Writes are atomic: a rejected write changes nothing. A database adapter maps
 *   its unique-constraint violations to ConflictError.
 * - Returned objects and arrays are copies; mutating them never changes stored
 *   state (NFR-03).
 * - The adapter does not check that a linked task exists; the use case does.
 */
export interface TagRepository {
  /** ConflictError on a duplicate `toTagKey(name)`. A duplicate id is a plain Error (programming error). */
  insert(tag: Tag): Promise<void>;
  /** All tags in creation order, as copies. */
  list(): Promise<Tag[]>;
  /** A copy of the tag, or null. */
  findById(id: string): Promise<Tag | null>;
  /** NotFoundError if no such tag; ConflictError if `(tagId, toTaskKey(title))` is already linked. */
  link(tagId: string, title: string): Promise<void>;
  /** NotFoundError if no such tag. Titles as stored, in link order, as a new array. */
  listLinkedTitles(tagId: string): Promise<string[]>;
}
