import Link from "next/link";
import { Pin } from "lucide-react";
import { DIFFICULTY_COLOR } from "@/lib/paths-ui";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export type PathCardData = {
  slug: string;
  title: string;
  emoji: string | null;
  difficulty: number;
  deckCount: number;
  wordCount: number;
  learnedPct: number;
  pinned: boolean;
};

export function PathCard({ p }: { p: PathCardData }) {
  const color = DIFFICULTY_COLOR[p.difficulty] ?? DIFFICULTY_COLOR[1];
  return (
    <Link
      href={`/paths/${p.slug}`}
      className="bg-card hover:border-primary/50 focus-visible:ring-ring/50 group relative flex w-60 shrink-0 snap-start flex-col rounded-2xl border p-3.5 shadow-sm transition-all outline-none hover:-translate-y-1 hover:shadow-lg focus-visible:ring-3 sm:w-64"
    >
      {p.pinned && (
        <span className="bg-primary text-primary-foreground absolute -top-2 -right-2 grid size-7 place-items-center rounded-full shadow">
          <Pin className="size-3.5" aria-label={vi.paths.pinnedBadge} />
        </span>
      )}
      <div className="flex min-h-11 items-start gap-2">
        <span aria-hidden className="text-xl leading-6">
          {p.emoji}
        </span>
        <h3 className="group-hover:text-primary line-clamp-2 text-[15px] leading-snug font-semibold">
          {p.title}
        </h3>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="bg-muted rounded-lg px-2 py-0.5 text-xs font-medium">
          📚 {vi.paths.decks(p.deckCount)}
        </span>
        <span className="bg-muted text-muted-foreground rounded-lg px-2 py-0.5 text-xs">
          {vi.common.words(p.wordCount)}
        </span>
        {p.learnedPct > 0 && (
          <span className="bg-primary/15 text-primary rounded-lg px-2 py-0.5 text-xs font-semibold">
            {p.learnedPct}%
          </span>
        )}
      </div>
      <div className="bg-background/60 mt-3 rounded-xl border p-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-widest">
          <span className="text-muted-foreground">{vi.paths.difficulty}</span>
          <span className={cn("tracking-normal", color.text)}>{p.difficulty}/5</span>
        </div>
        <div className="bg-muted h-1.5 overflow-hidden rounded-full">
          <div className={cn("h-full rounded-full", color.bar)} style={{ width: `${p.difficulty * 20}%` }} />
        </div>
      </div>
    </Link>
  );
}
