import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ModeGrid } from "@/components/study/mode-grid";
import { VoiceSettingsButton } from "@/components/speech/voice-settings";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { countReady, getTodayStat } from "@/lib/data/study";
import { db } from "@/lib/db";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.review.title };

export default async function ReviewPage({ searchParams }: PageProps<"/review">) {
  const user = await requireUser();
  const sp = await searchParams;
  const deckId = typeof sp.deck === "string" ? sp.deck : "all";
  const [due, today, deck] = await Promise.all([
    countReady(user.id, { deck: deckId, filter: "due" }),
    getTodayStat(user.id, user.timezone),
    deckId === "all"
      ? null
      : db.deck.findFirst({
          where: { id: deckId, OR: [{ ownerId: null }, { ownerId: user.id }] },
          select: { title: true },
        }),
  ]);
  const cap = Math.max(0, user.dailyReviewCap - today.reviewed);

  return (
    <>
      <PageHeader title={vi.review.title} description={deck ? deck.title : vi.review.subtitle} />
      {due === 0 ? (
        <EmptyState icon={CalendarCheck} title={vi.review.nothingDue} body={vi.review.nothingDueBody}>
          <Button asChild className="h-11 rounded-xl px-5">
            <Link href={deckId === "all" ? "/decks" : `/learn/${deckId}`}>{vi.review.learnNew}</Link>
          </Button>
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-2xl font-bold">
              <span className="text-primary">{vi.review.due(due)}</span>
            </p>
            <VoiceSettingsButton />
          </div>
          {due > cap && <p className="text-muted-foreground mb-4 text-sm">{vi.review.capNote(cap)}</p>}
          <ModeGrid href={(mode) => `/review/play?${new URLSearchParams({ mode, deck: deckId })}`} />
        </>
      )}
    </>
  );
}
