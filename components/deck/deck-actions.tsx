"use client";

import Link from "next/link";
import { useTransition } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  ChevronDown,
  Copy,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { copyDeckToMine, toggleLibraryDeck } from "@/lib/actions/library";
import { vi } from "@/lib/i18n/vi";

const MODES = ["flashcard", "quiz", "match", "typing", "dictation", "cloze"] as const;

export function DeckActions({
  deckId,
  isSystem,
  inLibrary,
}: {
  deckId: string;
  isSystem: boolean;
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-11 rounded-xl px-4">
              <Dumbbell /> {vi.deck.practice} <ChevronDown className="opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {MODES.map((m) => (
              <DropdownMenuItem key={m} asChild className="h-10">
                <Link href={`/practice/${deckId}?mode=${m}`}>{vi.deck.practiceModes[m]}</Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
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
