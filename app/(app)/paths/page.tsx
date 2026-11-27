import type { Metadata } from "next";
import Link from "next/link";
import { Pin, Route } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { getDeckProgress, listPaths } from "@/lib/data/decks";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.paths.title };

export default async function PathsPage() {
  const user = await requireUser();
  const paths = await listPaths(user.id);
  const deckIds = [...new Set(paths.flatMap((p) => p.stages.flatMap((s) => s.decks.map((d) => d.deckId))))];
  const progress = await getDeckProgress(user.id, deckIds);

  const items = paths
    .map((p) => {
      const ids = [...new Set(p.stages.flatMap((s) => s.decks.map((d) => d.deckId)))];
      const total = ids.reduce((n, id) => n + (progress.get(id)?.total ?? 0), 0);
      const mastered = ids.reduce((n, id) => n + (progress.get(id)?.mastered ?? 0), 0);
      const learned = ids.reduce((n, id) => n + (progress.get(id)?.learned ?? 0), 0);
      return {
        ...p,
        deckCount: ids.length,
        pinned: p.userPaths[0]?.pinned ?? false,
        masteredPct: total ? Math.round((mastered / total) * 100) : 0,
        learnedPct: total ? Math.round((learned / total) * 100) : 0,
      };
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.order - b.order);

  return (
    <>
      <PageHeader title={vi.paths.title} description={vi.paths.subtitle} />
      {items.length === 0 ? (
        <EmptyState icon={Route} title={vi.library.noContentTitle} body={vi.library.noContentBody} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((p) => (
            <Link
              key={p.id}
              href={`/paths/${p.slug}`}
              className="bg-card hover:border-primary/40 focus-visible:ring-ring/50 group relative flex flex-col rounded-2xl border p-5 shadow-sm transition-all outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3"
            >
              {p.pinned && (
                <span className="bg-primary/10 text-primary absolute top-4 right-4 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
                  <Pin className="size-3" /> {vi.paths.pinnedBadge}
                </span>
              )}
              <div className="flex items-center gap-3">
                <span
                  className="bg-secondary grid size-14 place-items-center rounded-2xl text-3xl"
                  aria-hidden
                >
                  {p.emoji}
                </span>
                <div>
                  <h2 className="group-hover:text-primary text-lg font-semibold">{p.title}</h2>
                  <p className="text-muted-foreground text-sm">
                    {p.levelFrom} → {p.levelTo}
                  </p>
                </div>
              </div>
              <p className="text-muted-foreground mt-3 text-sm">{p.description}</p>
              <div className="mt-auto pt-4">
                <div className="text-muted-foreground mb-1.5 flex justify-between text-xs">
                  <span>
                    {vi.paths.stages(p.stages.length)} · {vi.paths.decks(p.deckCount)}
                  </span>
                  <span className={p.masteredPct > 0 ? "text-primary font-medium" : undefined}>
                    {vi.paths.progress(p.masteredPct)}
                  </span>
                </div>
                <Progress
                  value={p.learnedPct}
                  className="h-1.5"
                  aria-label={`${vi.deck.learned} ${p.learnedPct}%`}
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
