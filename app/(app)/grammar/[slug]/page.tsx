import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, PencilLine } from "lucide-react";
import { LessonContent } from "@/components/grammar/lesson-content";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getTopicPage } from "@/lib/data/grammar";
import { isDue } from "@/lib/grammar/progress";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/grammar/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const user = await requireUser();
  const data = await getTopicPage(slug, user.id);
  return { title: data ? data.topic.title : vi.grammar.title };
}

export default async function TopicPage({ params }: PageProps<"/grammar/[slug]">) {
  const { slug } = await params;
  const user = await requireUser();
  const data = await getTopicPage(slug, user.id);
  if (!data) notFound();
  const { topic, progress, prev, next } = data;
  const due = isDue(progress, new Date());
  const started = progress.status !== "NOT_STARTED";

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/grammar"
        className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" /> {vi.grammar.backToList}
      </Link>

      <header className="mb-6">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-2 py-0.5 text-xs font-bold text-white">
            {vi.grammar.stage(topic.stage)} · {topic.level}
          </span>
          <span className="bg-muted rounded-lg px-2 py-0.5 text-xs font-medium">{topic.category}</span>
          {topic.goals.map((g) => (
            <span key={g} className="bg-primary/10 text-primary rounded-lg px-2 py-0.5 text-xs font-semibold">
              {vi.grammar.goals[g]}
            </span>
          ))}
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{topic.title}</h1>
        {topic.titleEn && <p className="text-muted-foreground text-lg">{topic.titleEn}</p>}
        <p className="text-foreground/80 mt-2">{topic.summary}</p>
      </header>

      <div
        className={cn(
          "mb-8 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center",
          progress.status === "MASTERED" ? "border-emerald-500/30 bg-emerald-500/5" : "bg-card",
        )}
      >
        <div className="min-w-0 flex-1 text-sm">
          <p className="flex items-center gap-1.5 font-semibold">
            {progress.status === "MASTERED" && <CheckCircle2 className="size-4 text-emerald-500" />}
            {vi.grammar.yourProgress}: {vi.grammar.status[progress.status]}
            {due && <span className="ml-1 text-amber-600 dark:text-amber-400">· {vi.grammar.due}</span>}
          </p>
          <p className="text-muted-foreground mt-0.5">
            {started
              ? [vi.grammar.best(progress.bestScore), vi.grammar.attempts(progress.attempts)].join(" · ")
              : vi.grammar.masteredRule}
            {progress.dueAt &&
              !due &&
              ` · ${vi.grammar.dueOn(progress.dueAt.toLocaleDateString("vi-VN", { timeZone: user.timezone }))}`}
          </p>
        </div>
        <Button asChild className="h-12 rounded-xl px-6 text-base font-semibold">
          <Link href={`/grammar/${topic.slug}/practice`}>
            <PencilLine /> {started ? vi.grammar.practiceAgain : vi.grammar.practiceBtn}
          </Link>
        </Button>
      </div>

      <LessonContent md={topic.contentMd} />

      <div className="mt-10 flex flex-col gap-3 border-t pt-6">
        <Button asChild size="lg" className="h-14 rounded-2xl text-base font-semibold">
          <Link href={`/grammar/${topic.slug}/practice`}>
            <PencilLine /> {vi.grammar.practiceBtn}
          </Link>
        </Button>
        <nav className="grid grid-cols-2 gap-3">
          {prev ? (
            <Link
              href={`/grammar/${prev.slug}`}
              className="bg-card hover:bg-muted rounded-2xl border p-3 text-sm"
            >
              <span className="text-muted-foreground flex items-center gap-1">
                <ArrowLeft className="size-3.5" /> {vi.grammar.prev}
              </span>
              <span className="line-clamp-1 font-semibold">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/grammar/${next.slug}`}
              className="bg-card hover:bg-muted rounded-2xl border p-3 text-right text-sm"
            >
              <span className="text-muted-foreground flex items-center justify-end gap-1">
                {vi.grammar.next} <ArrowRight className="size-3.5" />
              </span>
              <span className="line-clamp-1 font-semibold">{next.title}</span>
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
