import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookCheck,
  BookOpenText,
  CalendarClock,
  Dumbbell,
  GraduationCap,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getContinueDeck, getDashboard } from "@/lib/data/dashboard";
import { getGrammarSuggestion } from "@/lib/data/grammar";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.nav.dashboard };

function GoalRing({ value, max }: { value: number; max: number }) {
  const pct = max ? Math.min(1, value / max) : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" className="size-20 -rotate-90" aria-hidden>
      <circle cx="40" cy="40" r={r} fill="none" strokeWidth="8" className="stroke-muted" />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
        className="stroke-primary transition-[stroke-dashoffset] duration-700"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
      />
    </svg>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const [d, next, grammar] = await Promise.all([
    getDashboard(user.id, user.timezone),
    getContinueDeck(user.id),
    getGrammarSuggestion(user.id),
  ]);
  const firstName = user.name?.trim().split(/\s+/).pop();
  const goal = user.dailyNewWords;

  const stats = [
    { icon: GraduationCap, label: vi.dashboard.stats.learned, value: d.learned },
    { icon: BookCheck, label: vi.dashboard.stats.mastered, value: d.mastered },
    { icon: CalendarClock, label: vi.dashboard.stats.due, value: d.due },
    {
      icon: Target,
      label: vi.dashboard.stats.accuracy,
      value: d.accuracy7d === null ? "—" : `${d.accuracy7d}%`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            {firstName ? vi.dashboard.greeting(firstName) : vi.dashboard.greetingFallback}
          </h1>
          <p className="text-muted-foreground mt-1">{vi.dashboard.subtitle}</p>
        </div>
        <div className="bg-card flex items-center gap-3 rounded-2xl border p-3 pr-5 shadow-sm">
          <div className="relative">
            <GoalRing value={d.newToday} max={goal} />
            <span className="absolute inset-0 grid place-items-center text-sm font-bold tabular-nums">
              {Math.min(d.newToday, goal)}/{goal}
            </span>
          </div>
          <div>
            <p className="font-semibold">{vi.dashboard.goalTitle}</p>
            <p className="text-muted-foreground text-sm">
              {vi.dashboard.goalBody(d.newToday, goal, d.reviewedToday)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          asChild
          size="lg"
          className="h-auto min-h-16 rounded-2xl py-3 text-base shadow-sm"
          disabled={d.due === 0}
        >
          <Link href="/review">
            <RotateCcw className="size-5" /> {vi.dashboard.reviewNow(d.due)}
          </Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="secondary"
          className="h-auto min-h-16 rounded-2xl py-3 text-base shadow-sm"
        >
          <Link href={next ? `/learn/${next.id}` : "/decks"} className="flex-col gap-0.5">
            <span className="flex items-center gap-2">
              <Sparkles className="size-5" /> {vi.dashboard.learnNew}
            </span>
            {next && (
              <span className="text-muted-foreground text-xs font-normal">
                {next.emoji} {next.title}
              </span>
            )}
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-card rounded-2xl border p-4 shadow-sm">
            <s.icon className="text-primary size-5" />
            <p className="mt-2 text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-muted-foreground text-sm">{s.label}</p>
          </div>
        ))}
      </div>

      <Link
        href="/practice"
        className="group relative flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-fuchsia-500 via-pink-500 to-orange-400 p-5 text-white shadow-lg transition-transform hover:-translate-y-0.5"
      >
        <span aria-hidden className="absolute -top-10 -right-10 size-36 rounded-full bg-white/15" />
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30">
          <Dumbbell className="size-7" />
        </span>
        <span>
          <span className="block text-lg font-bold">{vi.dashboard.practiceTitle}</span>
          <span className="text-sm text-white/85">{vi.dashboard.practiceBody}</span>
        </span>
      </Link>

      {(grammar.due > 0 || grammar.next) && (
        <Link
          href={grammar.due > 0 ? "/grammar/review" : `/grammar/${grammar.next!.slug}`}
          className="bg-card hover:border-primary/50 group flex items-center gap-4 rounded-2xl border p-4 shadow-sm transition-colors"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white">
            <BookOpenText className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-muted-foreground block text-xs font-semibold tracking-wide uppercase">
              {vi.dashboard.grammarTitle}
            </span>
            <span className="block truncate font-semibold">
              {grammar.due > 0
                ? vi.dashboard.grammarDue(grammar.due)
                : `${grammar.next!.started ? vi.grammar.continue : vi.grammar.nextUp}: ${grammar.next!.title}`}
            </span>
          </span>
          <ArrowRight className="text-primary size-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
