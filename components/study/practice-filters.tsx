"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { STUDY_COUNTS, STUDY_FILTERS, STUDY_ORDERS } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

type Deck = { id: string; title: string; emoji: string | null; ownerId: string | null };
type Value = { deck: string; filter: string; order: string; count: number };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="bg-card flex flex-col gap-1.5 rounded-2xl border p-3 shadow-sm">
      <span className="text-muted-foreground text-center text-xs font-semibold tracking-wide uppercase">
        {label}
      </span>
      <span className="relative">
        {children}
        <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
      </span>
    </label>
  );
}

const selectCls =
  "bg-muted/50 hover:bg-muted focus-visible:ring-ring/50 h-11 w-full appearance-none truncate rounded-xl border-0 pr-9 pl-3 text-base font-medium outline-none focus-visible:ring-3 sm:text-sm";

export function PracticeFilters({ decks, value }: { decks: Deck[]; value: Value }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function set(key: keyof Value, v: string) {
    const next = new URLSearchParams({ ...value, count: String(value.count), [key]: v });
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  }

  const system = decks.filter((d) => d.ownerId === null);
  const mine = decks.filter((d) => d.ownerId !== null);

  return (
    <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", pending && "opacity-70")}>
      <Field label={vi.practice.deck}>
        <select className={selectCls} value={value.deck} onChange={(e) => set("deck", e.target.value)}>
          <option value="all">{vi.practice.allDecks}</option>
          {mine.length > 0 && (
            <optgroup label={vi.practice.myDecks}>
              {mine.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.emoji} {d.title}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label={vi.practice.systemDecks}>
            {system.map((d) => (
              <option key={d.id} value={d.id}>
                {d.emoji} {d.title}
              </option>
            ))}
          </optgroup>
        </select>
      </Field>
      <Field label={vi.practice.filter}>
        <select className={selectCls} value={value.filter} onChange={(e) => set("filter", e.target.value)}>
          {STUDY_FILTERS.map((f) => (
            <option key={f} value={f}>
              {vi.practice.filters[f]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={vi.practice.order}>
        <select className={selectCls} value={value.order} onChange={(e) => set("order", e.target.value)}>
          {STUDY_ORDERS.map((o) => (
            <option key={o} value={o}>
              {vi.practice.orders[o]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={vi.practice.count}>
        <select className={selectCls} value={value.count} onChange={(e) => set("count", e.target.value)}>
          {STUDY_COUNTS.map((n) => (
            <option key={n} value={n}>
              {vi.practice.countOption(n)}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}
