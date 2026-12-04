import { Suspense } from "react";
import { TasksSection, TasksSectionFallback } from "@/presentation/task/components/tasks-section";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <h1 className="text-2xl font-semibold">Tasks</h1>
      <Suspense fallback={<TasksSectionFallback />}>
        <TasksSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
