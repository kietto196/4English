import type { Metadata } from "next";
import Link from "next/link";
import { Route } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { PathCard, type PathCardData } from "@/components/paths/path-card";
import { ScrollRow } from "@/components/paths/scroll-row";
import { requireUser } from "@/lib/auth/session";
import { getDeckProgress, listPaths } from "@/lib/data/decks";
import { PATH_GROUP_LABEL, PATH_GROUP_NOTE, PATH_GROUP_ORDER } from "@/lib/paths-ui";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: vi.paths.title };

export default async function PathsPage({ searchParams }: PageProps<"/paths">) {
  const user = await requireUser();
  const sp = await searchParams;
  const active =
    typeof sp.group === "string" && PATH_GROUP_ORDER.includes(sp.group as never) ? sp.group : "ALL";

  const paths = await listPaths(user.id);
  const deckIds = [...new Set(paths.flatMap((p) => p.stages.flatMap((s) => s.decks.map((d) => d.deckId))))];
  const progress = await getDeckProgress(user.id, deckIds);

  const cards = paths.map((p) => {
    const ids = [...new Set(p.stages.flatMap((s) => s.decks.map((d) => d.deckId)))];
    const total = ids.reduce((n, id) => n + (progress.get(id)?.total ?? 0), 0);
    const learned = ids.reduce((n, id) => n + (progress.get(id)?.learned ?? 0), 0);
    return {
      group: p.group,
      order: p.order,
      card: {
        slug: p.slug,
        title: p.title,
        emoji: p.emoji,
        difficulty: p.difficulty,
        deckCount: ids.length,
        wordCount: total,
        learnedPct: total ? Math.round((learned / total) * 100) : 0,
        pinned: p.userPaths[0]?.pinned ?? false,
      } satisfies PathCardData,
    };
  });

  const pinned = cards.filter((c) => c.card.pinned);
  const groups = PATH_GROUP_ORDER.filter((g) => active === "ALL" || g === active)
    .map((g) => ({
      key: g,
      items: cards.filter((c) => c.group === g).sort((a, b) => a.order - b.order),
    }))
    .filter((g) => g.items.length > 0);

  const tabs = [
    { key: "ALL", label: vi.common.all },
    ...PATH_GROUP_ORDER.map((g) => ({ key: g, label: PATH_GROUP_LABEL[g] })),
  ];

  return (
    <>
      <PageHeader title={vi.paths.title} description={vi.paths.subtitle} />

      <nav
        aria-label={vi.paths.groupsNav}
        className="-mx-4 mb-8 [scrollbar-width:none] overflow-x-auto px-4 md:mx-0 md:px-0"
      >
        <ul className="flex gap-2 md:flex-wrap">
          {tabs.map((t) => (
            <li key={t.key}>
              <Link
                href={t.key === "ALL" ? "/paths" : `/paths?group=${t.key}`}
                scroll={false}
                aria-current={active === t.key ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  active === t.key
                    ? "border-transparent bg-gradient-to-r from-emerald-400 to-teal-500 text-white shadow-md shadow-emerald-500/20"
                    : "bg-card hover:bg-muted",
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {cards.length === 0 ? (
        <EmptyState icon={Route} title={vi.library.noContentTitle} body={vi.library.noContentBody} />
      ) : (
        <div className="space-y-10">
          {active === "ALL" && pinned.length > 0 && (
            <Section title={vi.paths.pinnedSection} count={pinned.length}>
              {pinned.map((c) => (
                <PathCard key={c.card.slug} p={c.card} />
              ))}
            </Section>
          )}
          {groups.map((g) => (
            <Section
              key={g.key}
              title={PATH_GROUP_LABEL[g.key]}
              count={g.items.length}
              note={PATH_GROUP_NOTE[g.key]}
            >
              {g.items.map((c) => (
                <PathCard key={c.card.slug} p={c.card} />
              ))}
            </Section>
          ))}
        </div>
      )}
    </>
  );
}

function Section({
  title,
  count,
  note,
  children,
}: {
  title: string;
  count: number;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center gap-3 border-b pb-3">
        <h2 className="text-xl font-bold">{title}</h2>
        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-medium">
          {vi.paths.count(count)}
        </span>
        {note && <span className="text-muted-foreground ml-auto hidden text-sm md:inline">{note}</span>}
      </div>
      <ScrollRow>{children}</ScrollRow>
    </section>
  );
}
