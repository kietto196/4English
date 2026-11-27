import type { Metadata } from "next";
import Link from "next/link";
import { Search, SearchX } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { SpeakButton } from "@/components/speech/speak-button";
import { SaveWordButton } from "@/components/search/save-word-button";
import { requireUser } from "@/lib/auth/session";
import { searchWords } from "@/lib/data/decks";
import { db } from "@/lib/db";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.search.title };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 80);

  const [results, myDecks] = q
    ? await Promise.all([
        searchWords(user.id, q),
        db.deck.findMany({
          where: { ownerId: user.id },
          select: { id: true, title: true },
          orderBy: { updatedAt: "desc" },
        }),
      ])
    : [[], []];

  return (
    <>
      <PageHeader title={vi.search.title} />
      <form action="/search" role="search" className="relative mb-6">
        <label htmlFor="search-page-q" className="sr-only">
          {vi.search.placeholder}
        </label>
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
        <input
          id="search-page-q"
          name="q"
          type="search"
          defaultValue={q}
          autoFocus={!q}
          placeholder={vi.search.placeholder}
          className="bg-card focus-visible:ring-ring/50 h-12 w-full rounded-2xl border pr-4 pl-11 text-base outline-none focus-visible:ring-3"
        />
      </form>

      {!q ? (
        <EmptyState icon={Search} title={vi.search.title} body={vi.search.emptyQuery} />
      ) : results.length === 0 ? (
        <EmptyState icon={SearchX} title={vi.search.noResults(q)} body={vi.library.emptyBody} />
      ) : (
        <>
          <p className="text-muted-foreground mb-3 text-sm">{vi.search.resultsFor(q, results.length)}</p>
          <ul className="space-y-3">
            {results.map(({ word, decks }) => (
              <li key={word.id} className="bg-card rounded-2xl border p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <h2 className="text-lg font-semibold">{word.term}</h2>
                      <SpeakButton text={word.term} audioUrl={word.audioUrl} size="sm" />
                      {word.phonetic && (
                        <span className="text-muted-foreground text-sm">{word.phonetic}</span>
                      )}
                      {word.partOfSpeech && (
                        <span className="text-muted-foreground text-sm">
                          · {vi.pos[word.partOfSpeech] ?? word.partOfSpeech}
                        </span>
                      )}
                    </div>
                    <p className="mt-1">{word.meaningVi}</p>
                    {word.example && (
                      <p className="text-muted-foreground mt-1 text-sm italic">{word.example}</p>
                    )}
                  </div>
                  <SaveWordButton wordId={word.id} myDecks={myDecks} />
                </div>
                <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span>{vi.search.inDecks}</span>
                  {decks.map((d) => (
                    <Link
                      key={d.id}
                      href={`/decks/${d.id}`}
                      className="bg-secondary text-secondary-foreground hover:bg-accent rounded-lg px-2 py-1"
                    >
                      {d.emoji} {d.title}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
