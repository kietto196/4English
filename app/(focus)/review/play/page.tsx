import type { Metadata } from "next";
import Link from "next/link";
import { PartyPopper } from "lucide-react";
import { StudySession } from "@/components/study/study-session";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getDistractorPool, getReviewQueue, getTodayStat, parseStudyParams } from "@/lib/data/study";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.review.title };

export default async function ReviewPlayPage({ searchParams }: PageProps<"/review/play">) {
  const sp = await searchParams;
  const user = await requireUser();
  const p = parseStudyParams({ ...sp, mode: sp.mode ?? "flashcard" });
  const today = await getTodayStat(user.id, user.timezone);
  const cap = Math.max(0, user.dailyReviewCap - today.reviewed);
  const words = await getReviewQueue(user.id, p.deck, Math.min(cap, 100));
  const backHref = p.deck === "all" ? "/review" : `/review?deck=${p.deck}`;

  if (words.length === 0) {
    return (
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
        <EmptyState icon={PartyPopper} title={vi.session.reviewDone} body={vi.review.nothingDueBody}>
          <Button asChild className="h-11 rounded-xl px-5">
            <Link href="/dashboard">{vi.session.backHome}</Link>
          </Button>
        </EmptyState>
      </main>
    );
  }

  const pool = await getDistractorPool(user.id, words);
  return (
    <StudySession
      key={words.map((w) => w.id).join(",") + p.mode}
      context="review"
      mode={p.mode}
      words={words}
      pool={pool}
      exitHref={backHref}
      summaryTitle={vi.session.summaryPractice(words.length)}
      actions={[
        { label: vi.session.backHome, href: "/dashboard", primary: true },
        { label: vi.review.learnNew, href: "/decks" },
      ]}
    />
  );
}
