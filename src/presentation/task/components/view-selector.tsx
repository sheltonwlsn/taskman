import Link from "next/link";

/** Navigation landmark linking each registered view; the current one carries `aria-current` (§9.2). */
export function ViewSelector({ views, current }: { views: { id: string; label: string }[]; current: string }) {
  return (
    <nav aria-label="Task views" className="flex gap-4 text-sm">
      {views.map((view) => (
        <Link
          key={view.id}
          href={`/?view=${encodeURIComponent(view.id)}`}
          aria-current={view.id === current ? "page" : undefined}
          className="text-neutral-500 hover:text-neutral-900 aria-[current=page]:font-medium aria-[current=page]:text-neutral-900 dark:hover:text-neutral-100 dark:aria-[current=page]:text-neutral-100"
        >
          {view.label}
        </Link>
      ))}
    </nav>
  );
}
