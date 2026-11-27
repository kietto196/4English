import type { Metadata } from "next";
import Link from "next/link";
import { PartyPopper } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { GrammarSession } from "@/components/grammar/grammar-session";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getGrammarReview } from "@/lib/data/grammar";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.grammar.reviewTitle };

export default async function GrammarReviewPage() {
  const user = await requireUser();
  const { items } = await getGrammarReview(user.id);
  if (!items.length)
    return (
      <main className="mx-auto w-full max-w-xl px-4 py-16">
        <EmptyState icon={PartyPopper} title={vi.grammar.reviewEmptyTitle} body={vi.grammar.reviewEmptyBody}>
          <Button asChild className="h-11 rounded-xl px-6">
            <Link href="/grammar">{vi.grammar.toList}</Link>
          </Button>
        </EmptyState>
      </main>
    );
  return (
    <GrammarSession
      items={items}
      mode="review"
      title={vi.grammar.reviewTitle}
      exitHref="/grammar"
    />
  );
}
