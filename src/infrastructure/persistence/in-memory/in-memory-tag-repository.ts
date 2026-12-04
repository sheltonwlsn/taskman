import type { TagRepository } from "@/application/tag/tag-repository";
import { ConflictError, NotFoundError } from "@/domain/shared/errors";
import { toTagKey, type Tag } from "@/domain/tag/tag";
import { toTaskKey } from "@/domain/task/task";

/** A link record (TD-13 C): the tag id and the task's title as stored. */
interface LinkRecord {
  readonly tagId: string;
  readonly title: string;
}

/**
 * Process-local TagRepository. State is lost on restart and is NOT shared
 * between server instances, like InMemoryTaskRepository.
 *
 * Every write checks before it changes anything and has no `await` in between,
 * so a rejected write leaves state untouched (atomic).
 */
export class InMemoryTagRepository implements TagRepository {
  /** Keyed by tag id. Map preserves insertion (creation) order. */
  private readonly tags = new Map<string, Tag>();
  /** In link order. Identity is (tagId, toTaskKey(title)), like a join table's composite key. */
  private readonly links: LinkRecord[] = [];

  async insert(tag: Tag): Promise<void> {
    if (this.tags.has(tag.id)) {
      throw new Error(`A tag with id "${tag.id}" already exists: the IdGenerator repeated an id.`);
    }
    const key = toTagKey(tag.name);
    if ([...this.tags.values()].some((stored) => toTagKey(stored.name) === key)) {
      throw new ConflictError(`A tag named "${tag.name}" already exists.`);
    }
    this.tags.set(tag.id, structuredClone(tag));
  }

  async list(): Promise<Tag[]> {
    return [...this.tags.values()].map((tag) => structuredClone(tag));
  }

  async findById(id: string): Promise<Tag | null> {
    const tag = this.tags.get(id);
    return tag ? structuredClone(tag) : null;
  }

  async link(tagId: string, title: string): Promise<void> {
    this.requireTag(tagId);
    const key = toTaskKey(title);
    if (this.links.some((link) => link.tagId === tagId && toTaskKey(link.title) === key)) {
      throw new ConflictError(`The task "${title}" already has this tag.`);
    }
    this.links.push({ tagId, title });
  }

  async listLinkedTitles(tagId: string): Promise<string[]> {
    this.requireTag(tagId);
    return this.links.filter((link) => link.tagId === tagId).map((link) => link.title);
  }

  private requireTag(tagId: string): void {
    if (!this.tags.has(tagId)) {
      throw new NotFoundError(`No tag with id "${tagId}".`);
    }
  }
}
