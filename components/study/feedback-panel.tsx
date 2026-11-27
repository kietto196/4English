"use client";

import { useEffect, useRef } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpeakButton } from "@/components/speech/speak-button";
import type { SessionWord } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

/** Bảng phản hồi đúng/sai trượt lên từ đáy, luôn cho xem lại từ. Enter = tiếp tục. */
export function FeedbackPanel({
  correct,
  word,
  onContinue,
  children,
}: {
  correct: boolean;
  word: SessionWord;
  onContinue: () => void;
  children?: React.ReactNode;
}) {
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // tránh Enter vừa bấm để "Kiểm tra" kích hoạt luôn "Tiếp tục"
    const id = setTimeout(() => btn.current?.focus(), 80);
    return () => clearTimeout(id);
  }, []);

  return (
    <div
      role="status"
      className={cn(
        "animate-slide-up fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)]",
        correct
          ? "border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/80"
          : "border-rose-500/30 bg-rose-50 dark:bg-rose-950/80",
      )}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "flex items-center gap-2 text-lg font-bold",
              correct ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300",
            )}
          >
            {correct ? <CheckCircle2 className="size-6" /> : <XCircle className="size-6" />}
            {correct ? vi.session.correct : vi.session.wrong}
          </p>
          {children}
          <div className="mt-1 flex flex-wrap items-center gap-x-2">
            <span className="text-lg font-semibold">{word.term}</span>
            <SpeakButton text={word.term} audioUrl={word.audioUrl} size="sm" />
            {word.phonetic && <span className="text-muted-foreground text-sm">{word.phonetic}</span>}
            <span className="text-foreground/80">· {word.meaningVi}</span>
          </div>
          {word.example && <p className="text-muted-foreground mt-0.5 text-sm italic">{word.example}</p>}
        </div>
        <Button
          ref={btn}
          onClick={onContinue}
          className={cn(
            "h-12 rounded-xl px-8 text-base font-semibold sm:w-auto",
            correct
              ? "bg-emerald-600 hover:bg-emerald-600/90"
              : "bg-rose-600 text-white hover:bg-rose-600/90",
          )}
        >
          {vi.session.continue} <kbd className="ml-1 hidden text-xs opacity-70 sm:inline">↵</kbd>
        </Button>
      </div>
    </div>
  );
}
