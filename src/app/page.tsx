import { Suspense } from "react";
import { TagListProvider } from "@/presentation/tag/components/tag-list-provider";
import { TagsSection } from "@/presentation/tag/components/tags-section";
import { TasksSection, TasksSectionFallback } from "@/presentation/task/components/tasks-section";

/**
 * Everything on `/` (TD-17 A). The tag-list provider reads the store, so it sits
 * inside the <Suspense> boundary; it gives the rows' tag control and the Tags
 * section one shared tag list.
 */
export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <h1 className="text-2xl font-semibold">Tasks</h1>
      <Suspense fallback={<TasksSectionFallback />}>
        <TagListProvider>
          <TasksSection searchParams={searchParams} />
          <TagsSection />
        </TagListProvider>
      </Suspense>
    </main>
  );
}
