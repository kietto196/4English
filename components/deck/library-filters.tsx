"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Search, X } from "lucide-react";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

type Facets = { categories: string[]; levels: string[]; topics: string[] };

const selectCls =
  "bg-background focus-visible:ring-ring/50 h-11 min-w-0 rounded-xl border px-3 text-sm outline-none focus-visible:ring-3";

export function LibraryFilters({ facets }: { facets: Facets }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  const hasFilters = ["category", "level", "topic", "q"].some((k) => params.get(k));

  return (
    <div className={cn("mb-6 flex flex-col gap-2 md:flex-row", pending && "opacity-70")}>
      <form
        role="search"
        className="relative flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          update("q", String(new FormData(e.currentTarget).get("q") ?? "").trim());
        }}
      >
        <label htmlFor="deck-search" className="sr-only">
          {vi.library.searchPlaceholder}
        </label>
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <input
          id="deck-search"
          name="q"
          type="search"
          defaultValue={params.get("q") ?? ""}
          placeholder={vi.library.searchPlaceholder}
          className="bg-background focus-visible:ring-ring/50 h-11 w-full rounded-xl border pr-3 pl-9 text-base outline-none focus-visible:ring-3 md:text-sm"
        />
      </form>
      <div className="grid grid-cols-3 gap-2 md:flex">
        <select
          aria-label={vi.library.filterExam}
          className={selectCls}
          value={params.get("category") ?? ""}
          onChange={(e) => update("category", e.target.value)}
        >
          <option value="">{vi.library.filterExam}</option>
          {facets.categories.map((c) => (
            <option key={c} value={c}>
              {vi.categories[c] ?? c}
            </option>
          ))}
        </select>
        <select
          aria-label={vi.library.filterLevel}
          className={selectCls}
          value={params.get("level") ?? ""}
          onChange={(e) => update("level", e.target.value)}
        >
          <option value="">{vi.library.filterLevel}</option>
          {facets.levels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <select
          aria-label={vi.library.filterTopic}
          className={selectCls}
          value={params.get("topic") ?? ""}
          onChange={(e) => update("topic", e.target.value)}
        >
          <option value="">{vi.library.filterTopic}</option>
          {facets.topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      {hasFilters && (
        <button
          type="button"
          onClick={() => startTransition(() => router.replace(pathname, { scroll: false }))}
          className="text-muted-foreground hover:text-foreground flex h-11 items-center justify-center gap-1 rounded-xl px-3 text-sm"
        >
          <X className="size-4" /> {vi.common.clearFilters}
        </button>
      )}
    </div>
  );
}
