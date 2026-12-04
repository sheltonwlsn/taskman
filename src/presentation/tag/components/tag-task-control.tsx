"use client";

import { useId, useState, useTransition } from "react";
import { tagTaskAction } from "../actions";
import { useTags } from "./tags-context";

const buttonClass =
  "rounded-md border border-neutral-300 px-2 py-1 text-neutral-900 hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

/**
 * FR-07 from a task row, opened on demand (TECH-SPEC §14.6). Closed, it is one
 * button, so tag names are rendered once per open row rather than once per row
 * (R-10). Rendered nothing when no tags exist; the row leaves it out on
 * optimistic rows. A conflict (OQ-06) or not-found result shows on this row;
 * on success the control closes and `refresh()` re-renders the current view.
 * Rows never show their tags (OQ-09).
 */
export function TagTaskControl({ title }: { title: string }) {
  const tags = useTags();
  const [open, setOpen] = useState(false);
  const [tagId, setTagId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isTagging, startTransition] = useTransition();
  const panelId = useId();
  const selectId = useId();
  const errorId = useId();

  if (tags.length === 0) return null;

  // The first tag until the user picks one; tags are never deleted (D-17).
  const selected = tags.some((tag) => tag.id === tagId) ? tagId : tags[0].id;
  const describedBy = error ? errorId : undefined;

  function toggle() {
    setError(null);
    setOpen((current) => !current);
  }

  function apply() {
    setError(null);
    startTransition(async () => {
      const result = await tagTaskAction({ tagId: selected, title });
      if (result.ok) setOpen(false);
      else setError(result.error.message);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1 text-sm">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {open && (
          <span id={panelId} className="flex items-center gap-2">
            <label htmlFor={selectId} className="font-medium">
              Tag
            </label>
            <select
              id={selectId}
              value={selected}
              onChange={(e) => setTagId(e.target.value)}
              aria-describedby={describedBy}
              className="max-w-48 rounded-md border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700"
            >
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
            <button type="button" onClick={apply} disabled={isTagging} aria-describedby={describedBy} className={buttonClass}>
              Apply tag
            </button>
          </span>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          className={buttonClass}
        >
          Tag task
        </button>
      </div>
      {error && (
        <span id={errorId} className="text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}
