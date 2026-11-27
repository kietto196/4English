import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { StudySession } from "@/components/study/study-session";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getDistractorPool, getPracticeWords, parseStudyParams } from "@/lib/data/study";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.pages.practice };

export default async function PracticePlayPage({ params, searchParams }: PageProps<"/practice/[deckId]">) {
  const { deckId } = await params;
  const sp = await searchParams;
  const user = await requireUser();
  const p = parseStudyParams(sp, deckId);

  const words = await getPracticeWords(user.id, p);
  const hubHref = `/practice?${new URLSearchParams({ deck: p.deck, filter: p.filter, order: p.order, count: String(p.count) })}`;

  if (words.length === 0) {
    return (
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
        <EmptyState icon={SearchX} title={vi.session.empty} body={vi.practice.noneReady}>
          <Button asChild className="h-11 rounded-xl px-5">
            <Link href={hubHref}>{vi.session.backPractice}</Link>
          </Button>
        </EmptyState>
      </main>
    );
  }

  const pool = await getDistractorPool(user.id, words);
  const again = `/practice/${p.deck}?${new URLSearchParams({
    mode: p.mode,
    filter: p.filter,
    order: p.order,
    count: String(p.count),
    r: sp.r === "1" ? "2" : "1", // đổi URL để tải lại phiên mới
  })}`;

  return (
    <StudySession
      key={words.map((w) => w.id).join(",") + p.mode}
      context="practice"
      mode={p.mode}
      words={words}
      pool={pool}
      exitHref={hubHref}
      summaryTitle={vi.session.summaryPractice(words.length)}
      actions={[
        { label: vi.session.practiceAgain, href: again, primary: true },
        { label: vi.session.backPractice, href: hubHref },
      ]}
    />
  );
}
