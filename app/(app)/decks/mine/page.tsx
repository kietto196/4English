import type { Metadata } from "next";
import Link from "next/link";
import { FolderHeart, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { DeckCard } from "@/components/deck/deck-card";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getDeckProgress, listMyDecks } from "@/lib/data/decks";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.myDecks.title };

export default async function MyDecksPage() {
  const user = await requireUser();
  const { owned, added } = await listMyDecks(user.id);
  const progress = await getDeckProgress(
    user.id,
    [...owned, ...added].map((d) => d.id),
  );

  const createButton = (
    <Button asChild className="h-11 rounded-xl px-4">
      <Link href="/decks/new">
        <Plus /> {vi.myDecks.create}
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title={vi.myDecks.title} description={vi.myDecks.subtitle}>
        {createButton}
      </PageHeader>

      {owned.length === 0 && added.length === 0 ? (
        <EmptyState icon={FolderHeart} title={vi.myDecks.emptyTitle} body={vi.myDecks.emptyBody}>
          <Button asChild variant="outline" className="h-11 rounded-xl px-4">
            <Link href="/decks">{vi.myDecks.browse}</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {owned.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">{vi.myDecks.owned}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {owned.map((d) => (
                  <DeckCard key={d.id} deck={d} progress={progress.get(d.id)} />
                ))}
              </div>
            </section>
          )}
          {added.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">{vi.myDecks.added}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {added.map((d) => (
                  <DeckCard key={d.id} deck={d} progress={progress.get(d.id)} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
