import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PinPathButton } from "@/components/paths/pin-path-button";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { getDeckProgress, getPath, percent } from "@/lib/data/decks";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/paths/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const user = await requireUser();
  const path = await getPath(slug, user.id);
  return { title: path?.title ?? vi.paths.title };
}

export default async function PathDetailPage({ params }: PageProps<"/paths/[slug]">) {
  const { slug } = await params;
  const user = await requireUser();
  const path = await getPath(slug, user.id);
  if (!path) notFound();

  const deckIds = path.stages.flatMap((s) => s.decks.map((d) => d.deckId));
  const progress = await getDeckProgress(user.id, deckIds);
  const stagePct = (deckIdsInStage: string[]) => {
    const total = deckIdsInStage.reduce((n, id) => n + (progress.get(id)?.total ?? 0), 0);
    const m = deckIdsInStage.reduce((n, id) => n + (progress.get(id)?.mastered ?? 0), 0);
    return total ? Math.round((m / total) * 100) : 0;
  };

  return (
    <div className="space-y-6">
      <Link
        href="/paths"
        className="text-muted-foreground hover:text-foreground -ml-1 inline-flex h-9 items-center gap-1 rounded-lg px-1 text-sm"
      >
        <ChevronLeft className="size-4" /> {vi.paths.backToPaths}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span
            className="bg-secondary grid size-16 shrink-0 place-items-center rounded-2xl text-4xl"
            aria-hidden
          >
            {path.emoji}
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{path.title}</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {path.levelFrom} → {path.levelTo} · {vi.paths.stages(path.stages.length)}
            </p>
            <p className="text-muted-foreground mt-2 max-w-2xl">{path.description}</p>
          </div>
        </div>
        <PinPathButton pathId={path.id} pinned={path.userPaths[0]?.pinned ?? false} />
      </header>

      <ol className="relative space-y-8">
        {path.stages.map((stage, i) => {
          const pct = stagePct(stage.decks.map((d) => d.deckId));
          const done = pct === 100;
          return (
            <li key={stage.id} className="relative pl-12">
              {/* đường nối timeline */}
              {i < path.stages.length - 1 && (
                <span aria-hidden className="bg-border absolute top-10 bottom-[-2rem] left-[19px] w-0.5" />
              )}
              <span
                aria-hidden
                className={cn(
                  "absolute top-0 left-0 grid size-10 place-items-center rounded-full border-2 text-sm font-bold",
                  done
                    ? "border-primary bg-primary text-primary-foreground"
                    : pct > 0
                      ? "border-primary text-primary bg-background"
                      : "bg-background text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    {vi.paths.stage(i + 1)} · {stage.targetLevel}
                  </p>
                  <h2 className="text-lg font-semibold">{stage.title}</h2>
                </div>
                <span className="text-muted-foreground text-sm">{vi.paths.progress(pct)}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {stage.decks.map(({ deck }) => {
                  const p = progress.get(deck.id);
                  return (
                    <Link
                      key={deck.id}
                      href={`/decks/${deck.id}`}
                      className="bg-card hover:border-primary/40 focus-visible:ring-ring/50 flex items-center gap-3 rounded-2xl border p-3 transition-colors outline-none focus-visible:ring-3"
                    >
                      <span
                        className="bg-secondary grid size-11 shrink-0 place-items-center rounded-xl text-xl"
                        aria-hidden
                      >
                        {deck.emoji ?? "📘"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{deck.title}</p>
                        <div className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
                          <Progress
                            value={percent(p, "learned")}
                            className="h-1.5 flex-1"
                            aria-label={`${vi.deck.learned} ${percent(p, "learned")}%`}
                          />
                          <span className="tabular-nums">
                            {p?.mastered ?? 0}/{deck._count.words}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
