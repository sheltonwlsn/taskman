import type { ReactNode } from "react";
import { getTagViews } from "../queries";
import { TagsProvider } from "./tags-context";

/**
 * Server Component: reads the tags once per render and provides them to the
 * client components below (TECH-SPEC §14.6). It reads the store, so it must be
 * rendered inside <Suspense>.
 */
export async function TagListProvider({ children }: { children: ReactNode }) {
  const tags = await getTagViews();
  return <TagsProvider tags={tags}>{children}</TagsProvider>;
}
