"use client";

import { useState, useTransition } from "react";
import { EyeOff, MoreVertical, RotateCcw, Star } from "lucide-react";
import { toast } from "sonner";
import { SpeakButton } from "@/components/speech/speak-button";
import { MemoryDot } from "@/components/deck/memory-dot";
import { WordDialog, type WordDetail } from "@/components/deck/word-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { updateWordProgress } from "@/lib/actions/library";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export type WordRow = WordDetail & { starred: boolean; suspended: boolean };

export function WordList({ words }: { words: WordRow[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const open = words.find((w) => w.id === openId) ?? null;

  function act(wordId: string, action: "star" | "suspend" | "reset") {
    startTransition(async () => {
      const res = await updateWordProgress({ wordId, action });
      if (res.ok) toast.success(res.message);
      else toast.error(res.error);
    });
  }

  if (words.length === 0) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{vi.deck.emptyWords}</p>;
  }

  return (
    <>
      <ul className={cn("bg-card divide-y rounded-2xl border", pending && "opacity-80")}>
        {words.map((w) => (
          <li
            key={w.id}
            className={cn("flex items-center gap-1 py-1 pr-1 pl-3 sm:gap-2", w.suspended && "opacity-55")}
          >
            <MemoryDot level={w.level} />
            <SpeakButton text={w.term} audioUrl={w.audioUrl} size="sm" />
            <button
              type="button"
              onClick={() => setOpenId(w.id)}
              className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center rounded-lg px-2 py-1.5 text-left outline-none focus-visible:ring-3 sm:flex-row sm:items-center sm:justify-start sm:gap-4"
            >
              <span className="flex min-w-0 items-baseline gap-2 sm:w-64 sm:shrink-0">
                <span className="truncate font-semibold">{w.term}</span>
                <span className="text-muted-foreground hidden truncate text-xs sm:inline">{w.phonetic}</span>
              </span>
              <span className="text-muted-foreground sm:text-foreground/90 min-w-0 truncate text-sm">
                {w.partOfSpeech && (
                  <em className="text-muted-foreground mr-1.5 text-xs not-italic">
                    ({vi.pos[w.partOfSpeech] ?? w.partOfSpeech})
                  </em>
                )}
                {w.meaningVi}
              </span>
              {w.suspended && (
                <span className="bg-muted text-muted-foreground mt-1 rounded-md px-1.5 py-0.5 text-[11px] sm:mt-0 sm:ml-auto">
                  {vi.deck.suspendedBadge}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => act(w.id, "star")}
              aria-pressed={w.starred}
              aria-label={w.starred ? vi.deck.unstar : vi.deck.star}
              className="hover:bg-muted focus-visible:ring-ring/50 grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3"
            >
              <Star
                className={cn(
                  "size-5",
                  w.starred ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
                )}
              />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={vi.common.more}
                className="hover:bg-muted focus-visible:ring-ring/50 text-muted-foreground grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3"
              >
                <MoreVertical className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="h-10" onSelect={() => act(w.id, "suspend")}>
                  <EyeOff /> {w.suspended ? vi.deck.unsuspend : vi.deck.suspend}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="h-10"
                  disabled={w.level === 0}
                  onSelect={() => act(w.id, "reset")}
                >
                  <RotateCcw /> {vi.deck.resetProgress}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
      <WordDialog word={open} onOpenChange={(o) => !o && setOpenId(null)} />
    </>
  );
}
