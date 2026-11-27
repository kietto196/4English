import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Play } from "lucide-react";
import { PinPathButton } from "@/components/paths/pin-path-button";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getDeckProgress, getPath, percent } from "@/lib/data/decks";
import { DIFFICULTY_COLOR, PATH_GROUP_LABEL } from "@/lib/paths-ui";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

/** Bỏ tiền tố trùng với lộ trình ("CNTT: Lập trình" → "Lập trình"). */
function shortTitle(title: string) {
  const i = title.indexOf(": ");
  return i > 0 && i < 24 ? title.slice(i + 2) : title;
}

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
  const total = deckIds.reduce((n, id) => n + (progress.get(id)?.total ?? 0), 0);
  const learned = deckIds.reduce((n, id) => n + (progress.get(id)?.learned ?? 0), 0);
  const pct = total ? Math.round((learned / total) * 100) : 0;
  const color = DIFFICULTY_COLOR[path.difficulty] ?? DIFFICULTY_COLOR[1];

  // Bộ tiếp theo nên học: bộ đầu tiên còn từ chưa học.
  const nextDeck = deckIds.find((id) => {
    const p = progress.get(id);
    return !p || p.learned < p.total;
  });

  // số thứ tự liên tục qua các chặng
  const numberOf = new Map(deckIds.map((id, i) => [id, i + 1]));
  return (
    <div className="space-y-8">
      <header className="bg-card relative overflow-hidden rounded-3xl border p-5 shadow-sm md:p-6">
        <span
          aria-hidden
          className="bg-primary/10 absolute -top-16 -right-16 size-48 rounded-full blur-2xl"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link
              href="/paths"
              aria-label={vi.paths.backToPaths}
              className="bg-background hover:bg-muted grid size-11 shrink-0 place-items-center rounded-xl border"
            >
              <ArrowLeft className="size-5" />
            </Link>
            <div>
              <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                {PATH_GROUP_LABEL[path.group]} · {path.levelFrom} → {path.levelTo}
              </p>
              <h1 className="mt-0.5 text-2xl font-bold tracking-tight md:text-3xl">
                <span aria-hidden>{path.emoji}</span> {path.title}
              </h1>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="bg-muted rounded-full px-3 py-1 text-sm font-semibold">
                  {vi.paths.decks(deckIds.length)}
                </span>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  {vi.paths.vocabCount(total)}
                </span>
                <span className="rounded-full bg-violet-500/15 px-3 py-1 text-sm font-semibold text-violet-600 dark:text-violet-400">
                  {vi.paths.completed(pct)}
                </span>
                <span className={cn("bg-muted rounded-full px-3 py-1 text-sm font-semibold", color.text)}>
                  {vi.paths.difficulty} {path.difficulty}/5
                </span>
              </div>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto">
            <PinPathButton pathId={path.id} pinned={path.userPaths[0]?.pinned ?? false} />
            {nextDeck && (
              <Button
                asChild
                className="h-11 rounded-xl border-0 bg-gradient-to-r from-emerald-400 to-teal-500 px-5 font-semibold text-white shadow-md shadow-emerald-500/20 hover:opacity-95"
              >
                <Link href={`/learn/${nextDeck}`}>
                  <Clock /> {vi.paths.studySpaced}
                </Link>
              </Button>
            )}
          </div>
        </div>
        <p className="text-muted-foreground relative mt-4 max-w-3xl text-sm">{path.description}</p>
        <div className="relative mt-4 border-t pt-4">
          <p className="text-muted-foreground mb-2 text-sm">{vi.paths.progressWords(learned, total)}</p>
          <div className="bg-muted h-2.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-[width] duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </header>

      {path.stages.map((stage) => (
        <section key={stage.id}>
          <div className="mb-3 flex flex-wrap items-baseline gap-2">
            <h2 className="text-lg font-bold">{stage.title}</h2>
            <span className="text-muted-foreground text-sm">· {stage.targetLevel}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {stage.decks.map(({ deck }) => {
              const n = numberOf.get(deck.id) ?? 0;
              const p = progress.get(deck.id);
              const lp = percent(p, "learned");
              const started = (p?.learned ?? 0) > 0;
              const done = lp === 100;
              return (
                <div
                  key={deck.id}
                  className={cn(
                    "bg-card group hover:border-primary/50 relative flex items-center gap-3 rounded-2xl border p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md",
                    started && "border-primary/30",
                  )}
                >
                  <Link
                    href={`/decks/${deck.id}`}
                    className="absolute inset-0 rounded-2xl"
                    aria-label={deck.title}
                  />
                  <span
                    className={cn(
                      "grid size-12 shrink-0 place-items-center rounded-full text-lg font-bold",
                      done
                        ? "bg-gradient-to-br from-emerald-400 to-teal-500 text-white"
                        : started
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {n}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 leading-snug font-semibold">
                      <span aria-hidden>{deck.emoji}</span> {shortTitle(deck.title)}
                    </p>
                    <div className="text-muted-foreground mt-1 flex items-center justify-between text-xs">
                      <span>
                        {p?.learned ?? 0} / {deck._count.words} {vi.paths.wordsUnit}
                      </span>
                      <span className={cn("font-semibold", lp > 0 && "text-primary")}>{lp}%</span>
                    </div>
                    <div className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
                      <div className="bg-primary h-full rounded-full" style={{ width: `${lp}%` }} />
                    </div>
                  </div>
                  <Link
                    href={`/learn/${deck.id}`}
                    aria-label={`${vi.deck.learnNew}: ${deck.title}`}
                    className="bg-primary text-primary-foreground relative z-10 grid size-11 shrink-0 place-items-center rounded-full shadow-sm transition-transform hover:scale-110"
                  >
                    <Play className="size-4 fill-current" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
