import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { DeckActions } from "@/components/deck/deck-actions";
import { WordList, type WordRow } from "@/components/deck/word-list";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { getDeckForUser } from "@/lib/data/decks";
import { memoryLevel } from "@/lib/srs/level";
import { vi } from "@/lib/i18n/vi";

export async function generateMetadata({ params }: PageProps<"/decks/[id]">): Promise<Metadata> {
  const { id } = await params;
  const user = await requireUser();
  const deck = await getDeckForUser(id, user.id);
  return { title: deck?.title ?? vi.library.title };
}

export default async function DeckDetailPage({ params }: PageProps<"/decks/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const deck = await getDeckForUser(id, user.id);
  if (!deck) notFound();

  const rows: WordRow[] = deck.words.map((w) => {
    const cp = w.cardProgress[0];
    return {
      id: w.id,
      term: w.term,
      phonetic: w.phonetic,
      partOfSpeech: w.partOfSpeech,
      meaningVi: w.meaningVi,
      meaningEn: w.meaningEn,
      example: w.example,
      exampleVi: w.exampleVi,
      synonyms: w.synonyms,
      audioUrl: w.audioUrl,
      level: memoryLevel(cp),
      starred: cp?.starred ?? false,
      suspended: cp?.suspended ?? false,
    };
  });
  const total = rows.length;
  const learned = rows.filter((r) => r.level > 0).length;
  const mastered = rows.filter((r) => r.level === 5).length;
  const isSystem = deck.ownerId === null;

  return (
    <div className="space-y-6">
      <Link
        href={isSystem ? "/decks" : "/decks/mine"}
        className="text-muted-foreground hover:text-foreground -ml-1 inline-flex h-9 items-center gap-1 rounded-lg px-1 text-sm"
      >
        <ChevronLeft className="size-4" /> {isSystem ? vi.library.title : vi.myDecks.title}
      </Link>

      <header className="flex items-start gap-4">
        <span
          className="bg-secondary grid size-16 shrink-0 place-items-center rounded-2xl text-4xl"
          aria-hidden
        >
          {deck.emoji ?? "📘"}
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{deck.title}</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {[vi.categories[deck.category] ?? deck.category, deck.level, deck.topic]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {deck.description && <p className="text-muted-foreground mt-2 max-w-2xl">{deck.description}</p>}
        </div>
      </header>

      <div className="grid grid-cols-3 gap-3">
        {[
          [vi.deck.total, total],
          [vi.deck.learned, learned],
          [vi.deck.mastered, mastered],
        ].map(([label, value]) => (
          <div key={label as string} className="bg-card rounded-2xl border p-3 text-center sm:p-4">
            <div className="text-2xl font-bold tabular-nums">{value}</div>
            <div className="text-muted-foreground text-xs sm:text-sm">{label}</div>
          </div>
        ))}
      </div>
      <Progress
        value={total ? (learned / total) * 100 : 0}
        className="h-2"
        aria-label={`${vi.deck.learned} ${learned}/${total}`}
      />

      <DeckActions
        deckId={deck.id}
        isSystem={isSystem}
        isOwner={deck.ownerId === user.id}
        inLibrary={deck.userDecks.length > 0}
      />

      <section>
        <h2 className="mb-3 text-lg font-semibold">
          {vi.deck.wordList} <span className="text-muted-foreground font-normal">({total})</span>
        </h2>
        <WordList words={rows} />
      </section>
    </div>
  );
}
