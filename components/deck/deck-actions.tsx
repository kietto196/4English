"use client";

import Link from "next/link";
import { useTransition } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Copy,
  Download,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  Pencil,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { copyDeckToMine, toggleLibraryDeck } from "@/lib/actions/library";
import { vi } from "@/lib/i18n/vi";

export function DeckActions({
  deckId,
  isSystem,
  isOwner,
  inLibrary,
}: {
  deckId: string;
  isSystem: boolean;
  isOwner: boolean;
  inLibrary: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function run(fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        if (res.message) toast.success(res.message);
      } else toast.error(res.error ?? vi.common.genericError);
    });
  }

  const big = "h-12 rounded-xl text-base";
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild className={big}>
          <Link href={`/learn/${deckId}`}>
            <GraduationCap className="size-5" /> {vi.deck.learnNew}
          </Link>
        </Button>
        <Button asChild variant="secondary" className={big}>
          <Link href={`/review?deck=${deckId}`}>
            <RotateCcw className="size-5" /> {vi.deck.review}
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="h-11 rounded-xl px-4">
          <Link href={`/practice?deck=${deckId}`}>
            <Dumbbell /> {vi.deck.practice}
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-11 rounded-xl px-4">
          <Link href={`/games?deck=${deckId}`}>
            <Gamepad2 /> {vi.deck.play}
          </Link>
        </Button>
        {isSystem && (
          <Button
            variant="outline"
            className="h-11 rounded-xl px-4"
            disabled={pending}
            aria-pressed={inLibrary}
            onClick={() => run(() => toggleLibraryDeck(deckId))}
          >
            {inLibrary ? <BookmarkCheck className="text-primary" /> : <BookmarkPlus />}
            {inLibrary ? vi.deck.inLibrary : vi.deck.addToLibrary}
          </Button>
        )}
        {isOwner && (
          <Button asChild variant="outline" className="h-11 rounded-xl px-4">
            <Link href={`/decks/${deckId}/edit`}>
              <Pencil /> {vi.deck.edit}
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" className="h-11 rounded-xl px-4">
          <a href={`/decks/${deckId}/export`} download>
            <Download /> {vi.deck.exportCsv}
          </a>
        </Button>
        <Button
          variant="outline"
          className="h-11 rounded-xl px-4"
          disabled={pending}
          onClick={() => run(() => copyDeckToMine(deckId))}
        >
          <Copy /> {vi.deck.copy}
        </Button>
      </div>
    </div>
  );
}
