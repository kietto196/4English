import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyPopper } from "lucide-react";
import { StudySession } from "@/components/study/study-session";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getDistractorPool, getLearnBatch, getTodayStat } from "@/lib/data/study";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.pages.learn };

const BATCH = 10;

export default async function LearnPage({ params, searchParams }: PageProps<"/learn/[deckId]">) {
  const { deckId } = await params;
  const sp = await searchParams;
  const user = await requireUser();

  // N = số từ mới còn lại trong ngày (mặc định 10); hết chỉ tiêu vẫn cho học thêm 10 từ.
  const today = await getTodayStat(user.id, user.timezone);
  const left = user.dailyNewWords - today.newLearned;
  const size = sp.more || left <= 0 ? BATCH : Math.min(BATCH, left);

  const batch = await getLearnBatch(user.id, deckId, size);
  if (!batch) notFound();

  if (batch.words.length === 0) {
    return (
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
        <EmptyState icon={PartyPopper} title={vi.learn.noNewWords} body={vi.learn.noNewWordsBody}>
          <Button asChild className="h-11 rounded-xl px-5">
            <Link href={`/review?deck=${deckId}`}>{vi.learn.goReview}</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl px-5">
            <Link href="/decks">{vi.learn.goLibrary}</Link>
          </Button>
        </EmptyState>
      </main>
    );
  }

  const pool = await getDistractorPool(user.id, batch.words);
  const hasMore = batch.remaining > batch.words.length;

  return (
    <StudySession
      key={batch.words.map((w) => w.id).join(",")}
      context="learn"
      mode="mixed"
      words={batch.words}
      pool={pool}
      exitHref={`/decks/${deckId}`}
      summaryTitle={vi.session.summaryLearn(batch.words.length)}
      actions={[
        ...(hasMore
          ? [
              {
                label: vi.session.learnMore,
                href: `/learn/${deckId}?more=${sp.more === "1" ? "2" : "1"}`,
                primary: true,
              },
            ]
          : []),
        { label: vi.session.backHome, href: "/dashboard", primary: !hasMore },
      ]}
    />
  );
}
