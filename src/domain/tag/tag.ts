import { ValidationError } from "../shared/errors";

/**
 * Tag model: docs/product/BRIEF.md "Tag model" (D-12, D-13). A tag is a separate
 * entity with a system-generated id and a name; it is not a task attribute.
 * Links between tags and tasks live outside both (TECH-SPEC §14.1, §14.2).
 */
export interface Tag {
  /** System-generated and opaque (TD-14). Never changes. */
  readonly id: string;
  /** Trimmed, never blank, no maximum length. Unique by toTagKey (D-12). */
  readonly name: string;
}

export interface NewTagProps {
  id: string;
  name: string;
}

/** Factory enforcing the Tag invariants (D-12). */
export function createTag(props: NewTagProps): Tag {
  // A blank id is a wiring bug (the IdGenerator), not client input: a plain
  // Error, so it never surfaces as `errors.id`, a field the client never sent.
  if (props.id.trim().length === 0) {
    throw new Error("A tag id is required: the IdGenerator returned a blank id.");
  }

  const name = props.name.trim();
  if (name.length === 0) {
    throw new ValidationError("Tag name is required.", { name: ["Name is required."] });
  }
  // No maximum length (D-13).
  return { id: props.id, name };
}

/**
 * Name identity for uniqueness (D-12): trimmed, case-insensitive. Every
 * comparison of tag names MUST go through this function. Deliberately separate
 * from toTaskKey: OQ-01 decides title normalisation only.
 */
export function toTagKey(name: string): string {
  return name.trim().toLowerCase();
}
