"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Repeat } from "lucide-react";
import { SpeakButton } from "@/components/speech/speak-button";
import { useSpeech } from "@/components/speech/speech-provider";
import { useHotkeys } from "@/components/study/use-hotkeys";
import { newCard, previewIntervals, type Grade, type SrsCard } from "@/lib/srs";
import type { CardSnapshot, SessionWord } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

const GRADE_STYLE: Record<Grade, string> = {
  1: "bg-rose-500 hover:bg-rose-500/90 text-white",
  2: "bg-amber-500 hover:bg-amber-500/90 text-white",
  3: "bg-emerald-600 hover:bg-emerald-600/90 text-white",
  4: "bg-sky-600 hover:bg-sky-600/90 text-white",
};

function toCard(s: CardSnapshot | null): SrsCard {
  const now = new Date();
  if (!s) return newCard(now);
  return { ...s, dueAt: new Date(s.dueAt), lastReviewedAt: null };
}

export function FlashcardTask({
  word,
  showForecast,
  onGrade,
}: {
  word: SessionWord;
  showForecast: boolean;
  onGrade: (grade: Grade) => void;
}) {
  const { say, autoPlay } = useSpeech();
  const [flipped, setFlipped] = useState(false);
  const [reverse, setReverse] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [dragX, setDragX] = useState(0);
  const forecast = useMemo(() => previewIntervals(toCard(word.card), new Date()), [word.card]);

  const termSide = !reverse || flipped;
  useEffect(() => {
    if (autoPlay && termSide) void say(word.term, { audioUrl: word.audioUrl });
    // chỉ phát khi mặt có từ tiếng Anh xuất hiện
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.id, flipped, reverse]);

  useHotkeys((e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!flipped) setFlipped(true);
      else if (e.key === " ") void say(word.term, { audioUrl: word.audioUrl });
      else onGrade(3);
    } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
      onGrade(Number(e.key) as Grade);
    }
  });

  const front = (
    <div className="flex flex-col items-center gap-2 text-center">
      <p className="text-4xl font-bold tracking-tight break-words sm:text-5xl">{word.term}</p>
      {word.phonetic && <p className="text-muted-foreground text-lg">{word.phonetic}</p>}
      <SpeakButton text={word.term} audioUrl={word.audioUrl} size="lg" />
    </div>
  );
  const meaning = (
    <div className="flex flex-col items-center gap-2 text-center">
      {word.partOfSpeech && (
        <span className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-xs font-medium">
          {vi.pos[word.partOfSpeech] ?? word.partOfSpeech}
        </span>
      )}
      <p className="text-3xl font-bold break-words">{word.meaningVi}</p>
      {word.meaningEn && <p className="text-muted-foreground">{word.meaningEn}</p>}
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setReverse((r) => !r);
            setFlipped(false);
          }}
          aria-pressed={reverse}
          className="text-muted-foreground hover:bg-muted inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm"
        >
          <Repeat className="size-4" /> {vi.session.reverse}
        </button>
      </div>

      <div className="flip-scene">
        <div
          role="button"
          tabIndex={0}
          aria-label={vi.session.flip}
          onClick={() => setFlipped((f) => !f)}
          onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchMove={(e) => {
            if (!touch.current || !flipped) return;
            setDragX(e.touches[0].clientX - touch.current.x);
          }}
          onTouchEnd={() => {
            if (flipped && Math.abs(dragX) > 90) onGrade(dragX > 0 ? 3 : 1);
            setDragX(0);
            touch.current = null;
          }}
          className={cn(
            "flip-card h-[22rem] w-full cursor-pointer outline-none sm:h-96",
            flipped && "is-flipped",
          )}
          style={dragX ? { translate: `${dragX}px 0`, rotate: `${dragX / 30}deg` } : undefined}
        >
          <div className="flip-face bg-card flex flex-col items-center justify-center rounded-3xl border p-6 shadow-lg">
            {reverse ? meaning : front}
            <p className="text-muted-foreground absolute bottom-4 text-xs">
              {vi.session.flip} · <span className="hidden sm:inline">{vi.session.flipKey}</span>
            </p>
          </div>
          <div className="flip-face flip-back bg-card flex flex-col items-center justify-center gap-4 overflow-y-auto rounded-3xl border p-6 shadow-lg">
            {reverse ? front : meaning}
            {!reverse && <p className="text-xl font-semibold">{word.term}</p>}
            {word.example && (
              <div className="bg-muted/60 w-full max-w-md rounded-2xl p-3 text-center text-sm">
                <p>{word.example}</p>
                {word.exampleVi && <p className="text-muted-foreground mt-1">{word.exampleVi}</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      {flipped ? (
        <div className="animate-task-in">
          <div className="grid grid-cols-4 gap-2">
            {([1, 2, 3, 4] as Grade[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onGrade(g)}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center rounded-2xl px-1 py-2 font-semibold shadow-sm transition-transform active:scale-95",
                  GRADE_STYLE[g],
                )}
              >
                <span>{vi.session.grades[g]}</span>
                {showForecast && <span className="text-xs font-normal opacity-90">{forecast[g]}</span>}
                <kbd className="hidden text-[10px] opacity-70 sm:block">{g}</kbd>
              </button>
            ))}
          </div>
          <p className="text-muted-foreground mt-2 text-center text-xs sm:hidden">{vi.session.swipeHint}</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setFlipped(true)}
          className="bg-primary text-primary-foreground h-14 rounded-2xl text-base font-semibold shadow-sm transition-transform active:scale-[0.98]"
        >
          {vi.session.flip}
        </button>
      )}
    </div>
  );
}
