import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import { percent, type DeckProgress } from "@/lib/data/decks";
import { vi } from "@/lib/i18n/vi";

export type DeckCardData = {
  id: string;
  title: string;
  description?: string | null;
  category: string;
  level?: string | null;
  emoji?: string | null;
  _count: { words: number };
};

export function DeckCard({ deck, progress }: { deck: DeckCardData; progress?: DeckProgress }) {
  const mastered = percent(progress);
  const learned = percent(progress, "learned");
  return (
    <Link
      href={`/decks/${deck.id}`}
      className="bg-card hover:border-primary/40 focus-visible:ring-ring/50 group flex flex-col rounded-2xl border p-4 shadow-sm transition-all outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3"
    >
      <div className="flex items-start gap-3">
        <span
          className="bg-secondary grid size-12 shrink-0 place-items-center rounded-xl text-2xl"
          aria-hidden
        >
          {deck.emoji ?? "📘"}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="group-hover:text-primary leading-snug font-semibold">{deck.title}</h3>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {[vi.categories[deck.category] ?? deck.category, deck.level].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      {deck.description && (
        <p className="text-muted-foreground mt-3 line-clamp-2 text-sm">{deck.description}</p>
      )}
      <div className="mt-auto pt-4">
        <div className="text-muted-foreground mb-1.5 flex justify-between text-xs">
          <span>{vi.common.words(deck._count.words)}</span>
          <span className={mastered > 0 ? "text-primary font-medium" : undefined}>
            {vi.library.mastered(mastered)}
          </span>
        </div>
        <Progress value={learned} className="h-1.5" aria-label={`${vi.deck.learned} ${learned}%`} />
      </div>
    </Link>
  );
}
