"use client";

import { useEffect, useRef, useState } from "react";
import { SpeakButton } from "@/components/speech/speak-button";
import { useSpeech } from "@/components/speech/speech-provider";
import { FeedbackPanel } from "@/components/study/feedback-panel";
import { useHotkeys } from "@/components/study/use-hotkeys";
import type { OptionWord } from "@/lib/practice/answer";
import type { SessionWord } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export function QuizTask({
  word,
  dir,
  options,
  onAnswer,
  onNext,
}: {
  word: SessionWord;
  dir: "en-vi" | "vi-en";
  options: OptionWord[];
  onAnswer: (correct: boolean, durationMs: number) => void;
  onNext: () => void;
}) {
  const { say, autoPlay } = useSpeech();
  const [picked, setPicked] = useState<string | null>(null);
  const start = useRef(0);
  const answered = picked !== null;
  const correct = picked === word.id;

  useEffect(() => {
    start.current = performance.now();
    if (dir === "en-vi" && autoPlay) void say(word.term, { audioUrl: word.audioUrl });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.id]);

  function choose(id: string) {
    if (answered) return;
    setPicked(id);
    onAnswer(id === word.id, Math.round(performance.now() - start.current));
    if (dir === "vi-en") void say(word.term, { audioUrl: word.audioUrl });
  }

  useHotkeys((e) => {
    const n = Number(e.key);
    if (!answered && n >= 1 && n <= options.length) choose(options[n - 1].id);
    else if (answered && e.key === "Enter") {
      e.preventDefault();
      onNext();
    } else if (e.key === " ") {
      e.preventDefault();
      void say(word.term, { audioUrl: word.audioUrl });
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card flex min-h-48 flex-col items-center justify-center gap-2 rounded-3xl border p-6 text-center shadow-sm">
        <p className="text-muted-foreground text-sm font-medium">
          {dir === "en-vi" ? vi.session.chooseMeaning : vi.session.chooseWord}
        </p>
        {dir === "en-vi" ? (
          <>
            <p className="text-4xl font-bold tracking-tight break-words">{word.term}</p>
            <div className="flex items-center gap-1">
              {word.phonetic && <span className="text-muted-foreground">{word.phonetic}</span>}
              <SpeakButton text={word.term} audioUrl={word.audioUrl} />
            </div>
          </>
        ) : (
          <>
            <p className="text-3xl font-bold break-words">{word.meaningVi}</p>
            {word.partOfSpeech && (
              <p className="text-muted-foreground text-sm">
                ({vi.pos[word.partOfSpeech] ?? word.partOfSpeech})
              </p>
            )}
          </>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((o, i) => {
          const isAnswer = o.id === word.id;
          const isPicked = o.id === picked;
          return (
            <button
              key={o.id}
              type="button"
              disabled={answered}
              onClick={() => choose(o.id)}
              className={cn(
                "flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-medium transition-all",
                !answered && "bg-card hover:border-primary/50 hover:bg-accent/40 active:scale-[0.98]",
                answered && isAnswer && "animate-pop border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                answered &&
                  isPicked &&
                  !isAnswer &&
                  "animate-shake border-rose-500 bg-rose-50 dark:bg-rose-950/50",
                answered && !isAnswer && !isPicked && "opacity-50",
              )}
            >
              <kbd className="bg-muted text-muted-foreground grid size-7 shrink-0 place-items-center rounded-lg text-xs">
                {i + 1}
              </kbd>
              <span className="min-w-0 break-words">{dir === "en-vi" ? o.meaningVi : o.term}</span>
            </button>
          );
        })}
      </div>

      {answered && <FeedbackPanel correct={correct} word={word} onContinue={onNext} />}
    </div>
  );
}
