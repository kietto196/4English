import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { GrammarBrowser } from "@/components/grammar/grammar-browser";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getGrammarOverview } from "@/lib/data/grammar";
import { vi } from "@/lib/i18n/vi";
import { BookOpenText } from "lucide-react";

export const metadata: Metadata = { title: vi.grammar.title };

export default async function GrammarPage() {
  const user = await requireUser();
  const topics = await getGrammarOverview(user.id);
  if (!topics.length)
    return <EmptyState icon={BookOpenText} title={vi.grammar.title} body={vi.grammar.noResults} />;

  const mastered = topics.filter((t) => t.status === "MASTERED").length;
  const due = topics.filter((t) => t.due).length;
  const pct = Math.round((mastered / topics.length) * 100);
  const next = topics.find((t) => t.status === "LEARNING") ?? topics.find((t) => t.status === "NOT_STARTED");

  return (
    <>
      <PageHeader title={vi.grammar.title} description={vi.grammar.subtitle} />

      <div className="mb-8 grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="bg-card rounded-2xl border p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <p className="font-semibold">{vi.grammar.progress(mastered, topics.length)}</p>
            <span className="text-primary text-2xl font-black tabular-nums">{pct}%</span>
          </div>
          <div className="bg-muted h-2.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-500 to-fuchsia-500"
              style={{ width: `${Math.max(pct, 2)}%` }}
            />
          </div>
          {next && (
            <Link
              href={`/grammar/${next.slug}`}
              className="hover:bg-muted mt-3 -mb-1 flex items-center gap-2 rounded-xl py-1.5 text-sm"
            >
              <span className="text-muted-foreground">{vi.grammar.nextUp}:</span>
              <span className="font-semibold">{next.title}</span>
              <ArrowRight className="text-primary ml-auto size-4" />
            </Link>
          )}
        </div>
        <Button
          asChild
          variant={due ? "default" : "outline"}
          className="h-auto min-h-12 rounded-2xl px-6 text-base font-semibold"
        >
          <Link href="/grammar/review">
            <RotateCcw /> {vi.grammar.review}
            <span className="text-xs font-normal opacity-80">
              {due ? vi.grammar.reviewDue(due) : vi.grammar.reviewNone}
            </span>
          </Link>
        </Button>
      </div>

      <GrammarBrowser topics={topics} />
    </>
  );
}
