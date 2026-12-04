"use client";

import { useState } from "react";
import type { AppErrorPayload } from "../../shared/errors";
import { createTagAction } from "../actions";

const ERROR_ID = "tag-name-error";

/**
 * FR-05 entry point (TECH-SPEC §14.6). No optimistic row: the tag list updates
 * when `refresh()` delivers the server's list. The server validates everything
 * (trim, blank, D-12 uniqueness); this form only shows the outcome, linked to
 * the field with `aria-describedby` (§9.2).
 */
export function CreateTagForm() {
  const [name, setName] = useState("");
  const [error, setError] = useState<AppErrorPayload | null>(null);

  async function submit() {
    setError(null);
    const result = await createTagAction({ name });
    if (result.ok) {
      setName("");
    } else {
      setError(result.error);
    }
  }

  const message = error ? (error.fieldErrors?.name?.[0] ?? error.message) : undefined;

  return (
    <form action={submit} className="flex flex-col gap-1">
      <label htmlFor="tag-name" className="text-sm font-medium">
        Tag name
      </label>
      <div className="flex gap-3">
        <input
          id="tag-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded-md border border-neutral-300 bg-transparent px-3 py-2 outline-none focus:border-neutral-500 dark:border-neutral-700"
          {...(message ? { "aria-invalid": true as const, "aria-describedby": ERROR_ID } : {})}
        />
        <button
          type="submit"
          className="rounded-md bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          Create tag
        </button>
      </div>
      {message && (
        <p id={ERROR_ID} className="text-sm text-red-600">
          {message}
        </p>
      )}
    </form>
  );
}
