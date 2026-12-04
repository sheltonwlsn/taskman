import type { ComponentType } from "react";
import { allView } from "./views/all-view";
import { priorityView } from "./views/priority-view";
import { overdueView } from "./views/overdue-view";
import { byTagView } from "./views/by-tag-view";

/** The page's URL search params, as Next.js passes them (TD-09). */
export type ViewSearchParams = Record<string, string | string[] | undefined>;

/**
 * One entry per UI view (TD-09 A). The server resolves `?view=` to an entry
 * and renders its Component, which calls the matching use case. Views never
 * filter or sort on their own.
 */
export interface TaskViewEntry {
  /** The `view` search-param value. */
  id: string;
  /** Link text in the view selector. */
  label: string;
  /** §9.2: only `all` adds the optimistic row on create. */
  optimisticCreate: boolean;
  /** Server Component that loads and renders the view. Rendered inside <Suspense>. */
  Component: ComponentType<{ searchParams: ViewSearchParams }>;
}

/** Wave 1 slices each append one entry (and its import). */
export const TASK_VIEWS: readonly TaskViewEntry[] = [
  allView,
  priorityView,
  overdueView,
  byTagView,
];

/** An unknown, missing or repeated `view` shows all tasks (§9.1: the UI is forgiving). */
export function resolveView(view: ViewSearchParams[string]): TaskViewEntry {
  return TASK_VIEWS.find((entry) => entry.id === view) ?? allView;
}
