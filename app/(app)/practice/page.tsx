import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ModeGrid } from "@/components/study/mode-grid";
import { PracticeFilters } from "@/components/study/practice-filters";
import { VoiceSettingsButton } from "@/components/speech/voice-settings";
import { requireUser } from "@/lib/auth/session";
import { countReady, getPracticeDecks, parseStudyParams } from "@/lib/data/study";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: vi.practice.title };

export default async function PracticeHubPage({ searchParams }: PageProps<"/practice">) {
  const user = await requireUser();
  const p = parseStudyParams(await searchParams);
  const [decks, ready] = await Promise.all([getPracticeDecks(user.id), countReady(user.id, p)]);
  const deck = decks.some((d) => d.id === p.deck) ? p.deck : "all";
  const qs = (mode: string) =>
    `/practice/${deck}?${new URLSearchParams({ mode, filter: p.filter, order: p.order, count: String(p.count) })}`;

  return (
    <>
      <PageHeader title={vi.practice.title} description={vi.practice.subtitle} />
      <PracticeFilters decks={decks} value={{ deck, filter: p.filter, order: p.order, count: p.count }} />

      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{vi.practice.chooseMode}:</h2>
        <div className="flex items-center gap-2">
          <VoiceSettingsButton />
          <span
            className={cn(
              "inline-flex h-10 items-center rounded-full px-4 text-sm font-bold tracking-wide uppercase",
              ready > 0 ? "bg-primary/10 text-primary" : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
            )}
          >
            {vi.practice.ready(Math.min(ready, p.count))}
          </span>
        </div>
      </div>
      {ready === 0 && <p className="text-muted-foreground mb-4 text-sm">{vi.practice.noneReady}</p>}
      <ModeGrid href={qs} disabled={ready === 0} />
    </>
  );
}
