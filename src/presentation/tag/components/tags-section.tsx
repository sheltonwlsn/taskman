"use client";

import Link from "next/link";
import { CreateTagForm } from "./create-tag-form";
import { useTags } from "./tags-context";

/**
 * The Tags section on `/` (TD-17 A): the create form and every tag (FR-06), in
 * the order `listTags` returned. Each tag links to its view (FR-08, TD-09).
 */
export function TagsSection() {
  const tags = useTags();

  return (
    <section aria-labelledby="tags-heading" className="flex flex-col gap-4">
      <h2 id="tags-heading" className="text-xl font-semibold">
        Tags
      </h2>
      <CreateTagForm />
      {tags.length === 0 ? (
        <p className="text-neutral-500">No tags yet.</p>
      ) : (
        <ul aria-label="Tags" className="flex flex-wrap gap-2 text-sm">
          {tags.map((tag) => (
            <li key={tag.id} className="max-w-full">
              <Link
                href={`/?view=tag&tag=${encodeURIComponent(tag.id)}`}
                className="block truncate rounded-md border border-neutral-300 px-3 py-1 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                {tag.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
