"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { CheckCircle2, Clock, Search } from "lucide-react";
import type { TopicCard } from "@/lib/data/grammar";
import { GRAMMAR_GOALS, type GrammarGoal } from "@/lib/grammar/types";
import { normalizeSearch as foldText } from "@/lib/text";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

const STAGE_STYLE: Record<number, { badge: string; ring: string; bar: string }> = {
  1: { badge: "from-emerald-400 to-teal-500", ring: "hover:border-emerald-500/60", bar: "bg-emerald-500" },
  2: { badge: "from-sky-400 to-blue-500", ring: "hover:border-sky-500/60", bar: "bg-sky-500" },
  3: { badge: "from-violet-400 to-purple-500", ring: "hover:border-violet-500/60", bar: "bg-violet-500" },
  4: { badge: "from-amber-400 to-orange-500", ring: "hover:border-amber-500/60", bar: "bg-amber-500" },
  5: { badge: "from-rose-400 to-pink-500", ring: "hover:border-rose-500/60", bar: "bg-rose-500" },
  6: { badge: "from-fuchsia-400 to-indigo-500", ring: "hover:border-fuchsia-500/60", bar: "bg-fuchsia-500" },
};

function StatusPill({ t }: { t: TopicCard }) {
  if (t.due)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
        <Clock className="size-3" /> {vi.grammar.due}
      </span>
    );
  if (t.status === "MASTERED")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="size-3" /> {vi.grammar.status.MASTERED}
      </span>
    );
  if (t.status === "LEARNING")
    return (
      <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
        {vi.grammar.status.LEARNING}
      </span>
    );
  return <span className="text-muted-foreground text-xs">{vi.grammar.status.NOT_STARTED}</span>;
}

function TopicTile({ t }: { t: TopicCard }) {
  const style = STAGE_STYLE[t.stage] ?? STAGE_STYLE[1];
  return (
    <Link
      href={`/grammar/${t.slug}`}
      className={cn(
        "bg-card focus-visible:ring-ring/50 group flex flex-col rounded-2xl border p-4 shadow-xs transition-all outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3",
        style.ring,
        t.status === "MASTERED" && !t.due && "bg-emerald-500/[0.04]",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="leading-snug font-semibold">{t.title}</h3>
          {t.titleEn && <p className="text-muted-foreground text-sm">{t.titleEn}</p>}
        </div>
        <span className="bg-muted shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold">{t.level}</span>
      </div>
      <p className="text-muted-foreground mt-2 line-clamp-2 text-sm">{t.summary}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-3">
        <StatusPill t={t} />
        {t.bestScore > 0 && (
          <span className="text-muted-foreground text-xs">{vi.grammar.best(t.bestScore)}</span>
        )}
        <span className="ml-auto flex gap-1">
          {t.goals.map((g) => (
            <span
              key={g}
              className="bg-muted text-muted-foreground rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
            >
              {vi.grammar.goals[g]}
            </span>
          ))}
        </span>
      </div>
    </Link>
  );
}

/** Danh sách chủ đề theo 6 level, có ô tìm kiếm và lọc theo mục tiêu (TOEIC / IELTS / Giao tiếp). */
export function GrammarBrowser({ topics }: { topics: TopicCard[] }) {
  const [query, setQuery] = useState("");
  const [goal, setGoal] = useState<GrammarGoal | "ALL">("ALL");
  const q = foldText(useDeferredValue(query));

  const visible = topics.filter(
    (t) =>
      (goal === "ALL" || t.goals.includes(goal)) &&
      (!q || foldText(`${t.title} ${t.titleEn ?? ""} ${t.category} ${t.summary}`).includes(q)),
  );
  const stages = [...new Set(topics.map((t) => t.stage))].sort((a, b) => a - b);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{vi.grammar.searchPh}</span>
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={vi.grammar.searchPh}
            className="bg-card focus-visible:ring-ring/50 h-11 w-full rounded-xl border pr-3 pl-10 text-sm outline-none focus-visible:ring-3"
          />
        </label>
        <div role="radiogroup" className="flex gap-1.5 overflow-x-auto">
          {(["ALL", ...GRAMMAR_GOALS] as const).map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={goal === g}
              onClick={() => setGoal(g)}
              className={cn(
                "h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold transition-colors",
                goal === g ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted",
              )}
            >
              {g === "ALL" ? vi.grammar.goalAll : vi.grammar.goals[g]}
              {g !== "ALL" && (
                <span
                  className={cn(
                    "ml-1.5 text-xs font-normal",
                    goal === g ? "opacity-80" : "text-muted-foreground",
                  )}
                >
                  {vi.grammar.goalHint[g]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 && (
        <p className="text-muted-foreground py-10 text-center">{vi.grammar.noResults}</p>
      )}

      <div className="space-y-10">
        {stages.map((stage) => {
          const all = topics.filter((t) => t.stage === stage);
          const list = visible.filter((t) => t.stage === stage);
          if (!list.length) return null;
          const done = all.filter((t) => t.status === "MASTERED").length;
          const style = STAGE_STYLE[stage] ?? STAGE_STYLE[1];
          return (
            <section key={stage} aria-labelledby={`stage-${stage}`}>
              <div className="mb-4 flex items-center gap-3">
                <div
                  className={cn(
                    "grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-lg font-black text-white shadow-md",
                    style.badge,
                  )}
                >
                  {stage}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 id={`stage-${stage}`} className="text-lg font-bold">
                    {vi.grammar.stage(stage)} · {vi.grammar.stageNames[stage]}
                    <span className="text-muted-foreground ml-2 text-sm font-medium">{all[0]?.level}</span>
                  </h2>
                  <p className="text-muted-foreground truncate text-sm">{vi.grammar.stageDesc[stage]}</p>
                </div>
                <div className="hidden w-32 shrink-0 sm:block">
                  <p className="text-muted-foreground mb-1 text-right text-xs">
                    {vi.grammar.stageDone(done, all.length)}
                  </p>
                  <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                    <div
                      className={cn("h-full rounded-full", style.bar)}
                      style={{ width: `${(done / all.length) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((t) => (
                  <TopicTile key={t.id} t={t} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
