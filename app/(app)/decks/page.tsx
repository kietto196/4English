import type { Metadata } from "next";
import { Library, SearchX } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { DeckCard } from "@/components/deck/deck-card";
import { LibraryFilters } from "@/components/deck/library-filters";
import { requireUser } from "@/lib/auth/session";
import { getDeckProgress, getLibraryFacets, listSystemDecks } from "@/lib/data/decks";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.library.title };

const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

export default async function LibraryPage({ searchParams }: PageProps<"/decks">) {
  const user = await requireUser();
  const sp = await searchParams;
  const filters = { category: str(sp.category), level: str(sp.level), topic: str(sp.topic), q: str(sp.q) };

  const [decks, facets] = await Promise.all([listSystemDecks(filters), getLibraryFacets()]);
  const progress = await getDeckProgress(
    user.id,
    decks.map((d) => d.id),
  );
  const libraryEmpty = facets.categories.length === 0;

  return (
    <>
      <PageHeader title={vi.library.title} description={vi.library.subtitle} />
      {libraryEmpty ? (
        <EmptyState icon={Library} title={vi.library.noContentTitle} body={vi.library.noContentBody} />
      ) : (
        <>
          <LibraryFilters facets={facets} />
          {decks.length === 0 ? (
            <EmptyState icon={SearchX} title={vi.library.emptyTitle} body={vi.library.emptyBody} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {decks.map((d) => (
                <DeckCard key={d.id} deck={d} progress={progress.get(d.id)} />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
