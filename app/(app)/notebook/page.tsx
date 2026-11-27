import type { Metadata } from "next";
import Link from "next/link";
import { Dumbbell, Flame, Gamepad2, Library, Star } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { WordList } from "@/components/deck/word-list";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { countNotebook, getNotebook, type NotebookTab } from "@/lib/data/notebook";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: vi.notebook.title };

export default async function NotebookPage({ searchParams }: PageProps<"/notebook">) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab: NotebookTab = sp.tab === "hard" ? "hard" : "starred";

  const [counts, words] = await Promise.all([countNotebook(user.id), getNotebook(user.id, tab)]);
  const tabs = [
    { key: "starred" as const, label: vi.notebook.starred, icon: Star, n: counts.starred },
    { key: "hard" as const, label: vi.notebook.hard, icon: Flame, n: counts.hard },
  ];

  return (
    <>
      <PageHeader title={vi.notebook.title} description={vi.notebook.subtitle} />

      <nav aria-label={vi.notebook.tabsLabel} className="mb-6">
        <ul className="bg-muted flex gap-1 rounded-2xl p-1 sm:inline-flex">
          {tabs.map((t) => (
            <li key={t.key} className="flex-1">
              <Link
                href={`/notebook?tab=${t.key}`}
                scroll={false}
                aria-current={tab === t.key ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold whitespace-nowrap transition-colors",
                  tab === t.key ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.icon
                  className={cn(
                    "size-4",
                    tab === t.key && t.key === "starred" && "fill-amber-400 text-amber-400",
                  )}
                />
                {t.label}
                <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs tabular-nums">
                  {t.n}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {tab === "hard" && <p className="text-muted-foreground mt-2 text-sm">{vi.notebook.hardHint}</p>}
      </nav>

      {words.length === 0 ? (
        <EmptyState
          icon={tab === "starred" ? Star : Flame}
          title={tab === "starred" ? vi.notebook.emptyStarredTitle : vi.notebook.emptyHardTitle}
          body={tab === "starred" ? vi.notebook.emptyStarredBody : vi.notebook.emptyHardBody}
        >
          <Button asChild variant="outline" className="h-11 rounded-xl px-5">
            <Link href="/decks">
              <Library /> {vi.notebook.browse}
            </Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild className="h-11 rounded-xl px-5">
              <Link href={`/practice?filter=${tab}&count=50`}>
                <Dumbbell /> {vi.notebook.practice}
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl px-5">
              <Link href={`/games?filter=${tab}`}>
                <Gamepad2 /> {vi.notebook.games}
              </Link>
            </Button>
            <span className="text-muted-foreground ml-auto text-sm">{vi.notebook.count(words.length)}</span>
          </div>
          <WordList words={words} />
        </div>
      )}
    </>
  );
}
