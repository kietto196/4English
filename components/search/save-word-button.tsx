"use client";

import { useTransition } from "react";
import { BookmarkPlus, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { saveWordToMyDeck } from "@/lib/actions/library";
import { vi } from "@/lib/i18n/vi";

export function SaveWordButton({
  wordId,
  myDecks,
}: {
  wordId: string;
  myDecks: { id: string; title: string }[];
}) {
  const [pending, startTransition] = useTransition();

  function save(deckId?: string) {
    startTransition(async () => {
      const res = await saveWordToMyDeck({ wordId, deckId });
      if (res.ok) toast.success(res.message);
      else toast.error(res.error);
    });
  }

  // Chưa có bộ tự tạo → 1 nút, lưu vào "Từ đã lưu".
  if (myDecks.length === 0) {
    return (
      <Button variant="outline" className="h-10 rounded-xl" disabled={pending} onClick={() => save()}>
        <BookmarkPlus /> {vi.search.save}
      </Button>
    );
  }

  const hasSavedDeck = myDecks.some((d) => d.title === vi.search.savedDeckTitle);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-10 rounded-xl" disabled={pending}>
          <BookmarkPlus /> {vi.search.save} <ChevronDown className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-72">
        <DropdownMenuLabel>{vi.search.saveTo}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {!hasSavedDeck && (
          <DropdownMenuItem className="h-10" onSelect={() => save()}>
            ⭐ {vi.search.newSavedDeck}
          </DropdownMenuItem>
        )}
        {myDecks.map((d) => (
          <DropdownMenuItem key={d.id} className="h-10" onSelect={() => save(d.id)}>
            <span className="truncate">{d.title}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
