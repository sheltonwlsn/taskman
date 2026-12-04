import { CreateTaskForm, PendingTasksProvider } from "./create-task-form";
import { ViewSelector } from "./view-selector";
import { resolveView, TASK_VIEWS, type ViewSearchParams } from "./views";

/**
 * Server Component: reads the URL, resolves the view (TD-09) and renders it.
 * `searchParams` is request data under Cache Components, so this must be
 * rendered inside <Suspense> with the page's promise passed down unawaited.
 */
export async function TasksSection({ searchParams }: { searchParams: Promise<ViewSearchParams> }) {
  const params = await searchParams;
  const view = resolveView(params.view);
  const { Component } = view;

  return (
    <PendingTasksProvider enabled={view.optimisticCreate}>
      <section className="flex flex-col gap-6">
        <CreateTaskForm />
        <ViewSelector views={TASK_VIEWS.map(({ id, label }) => ({ id, label }))} current={view.id} />
        <Component searchParams={params} />
      </section>
    </PendingTasksProvider>
  );
}

export function TasksSectionFallback() {
  return <p className="text-neutral-500">Loading tasks…</p>;
}
