"use client";

import { useEffect, useRef, useState } from "react";
import { Lightbulb, Snail, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/components/speech/speech-provider";
import { FeedbackPanel } from "@/components/study/feedback-panel";
import { useHotkeys } from "@/components/study/use-hotkeys";
import { charDiff, countLetters, isCorrectAnswer, letterMask, type ClozeTask } from "@/lib/practice/answer";
import type { SessionWord } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export type InputResult = { correct: boolean; usedHint: boolean; durationMs: number };

/** Gõ từ / Nghe viết / Điền từ vào câu: cùng cách chấm (không phân biệt hoa thường, bỏ khoảng trắng thừa). */
export function InputTask({
  word,
  variant,
  cloze,
  onAnswer,
  onNext,
}: {
  word: SessionWord;
  variant: "typing" | "dictation" | "cloze";
  cloze?: ClozeTask;
  onAnswer: (r: InputResult) => void;
  onNext: () => void;
}) {
  const { say } = useSpeech();
  const [value, setValue] = useState("");
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);
  const [shake, setShake] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const start = useRef(0);

  const target = cloze ? cloze.answer : word.term;
  const accepted = cloze ? cloze.accepted : [word.term];

  const play = (rate = 1) => void say(word.term, { rate, audioUrl: rate === 1 ? word.audioUrl : null });

  useEffect(() => {
    start.current = performance.now();
    input.current?.focus();
    if (variant === "dictation") setTimeout(() => play(), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.id]);

  function submit(giveUp = false) {
    if (result !== null) return;
    if (!giveUp && value.trim() === "") {
      setShake(true);
      setTimeout(() => setShake(false), 450);
      return;
    }
    const ok = !giveUp && isCorrectAnswer(value, accepted);
    setResult(ok);
    onAnswer({ correct: ok, usedHint: hints > 0, durationMs: Math.round(performance.now() - start.current) });
    if (variant !== "dictation") play();
  }

  function hint() {
    if (result !== null) return;
    const n = Math.min(hints + 1, countLetters(target));
    setHints(n);
    // điền sẵn các ký tự gợi ý
    let shown = 0;
    let prefix = "";
    for (const ch of target) {
      if (/[A-Za-z]/.test(ch)) {
        if (shown >= n) break;
        shown++;
      }
      prefix += ch;
    }
    setValue(prefix);
    input.current?.focus();
  }

  useHotkeys(
    (e) => {
      // Kiểm tra: do form submit xử lý. Ở đây chỉ xử lý "Tiếp tục" sau khi đã chấm.
      if (result !== null && e.key === "Enter") {
        e.preventDefault();
        onNext();
      }
    },
    { allowInInput: true },
  );

  const diff = result === false && value.trim() ? charDiff(value, target) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card flex min-h-48 flex-col items-center justify-center gap-3 rounded-3xl border p-6 text-center shadow-sm">
        {variant === "typing" && (
          <>
            <p className="text-muted-foreground text-sm font-medium">{vi.session.typeTheWord}</p>
            <p className="text-3xl font-bold break-words">{word.meaningVi}</p>
            {word.partOfSpeech && (
              <p className="text-muted-foreground text-sm">
                ({vi.pos[word.partOfSpeech] ?? word.partOfSpeech})
              </p>
            )}
          </>
        )}
        {variant === "dictation" && (
          <>
            <p className="text-muted-foreground text-sm font-medium">{vi.session.listenAndType}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => play()}
                aria-label={vi.session.listen}
                className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-sky-500 to-cyan-500 text-white shadow-lg transition-transform active:scale-95"
              >
                <Volume2 className="size-9" />
              </button>
              <button
                type="button"
                onClick={() => play(0.7)}
                aria-label={vi.session.listenSlow}
                className="bg-secondary text-secondary-foreground grid size-14 place-items-center rounded-full transition-transform active:scale-95"
              >
                <Snail className="size-6" />
              </button>
            </div>
          </>
        )}
        {variant === "cloze" && cloze && (
          <>
            <p className="text-muted-foreground text-sm font-medium">{vi.session.fillBlank}</p>
            <p className="text-xl leading-relaxed sm:text-2xl">
              {cloze.before}
              <span className="border-primary text-primary mx-1 inline-block min-w-20 border-b-2 px-1 font-semibold">
                {result !== null ? cloze.answer : " "}
              </span>
              {cloze.after}
            </p>
            <p className="text-muted-foreground text-sm">
              {word.meaningVi}
              {word.exampleVi && <span className="block text-xs">{word.exampleVi}</span>}
            </p>
          </>
        )}
        <p
          className="text-muted-foreground font-mono text-lg tracking-widest"
          aria-label={vi.session.letters(countLetters(target))}
        >
          {letterMask(target, hints)}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-3"
      >
        <input
          ref={input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          readOnly={result !== null}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          aria-label={variant === "dictation" ? vi.session.typeWhatYouHear : vi.session.typeHere}
          placeholder={variant === "dictation" ? vi.session.typeWhatYouHear : vi.session.typeHere}
          className={cn(
            "bg-card focus-visible:ring-ring/50 h-16 w-full rounded-2xl border-2 px-5 text-center text-2xl font-semibold outline-none focus-visible:ring-3",
            shake && "animate-shake",
            result === true && "border-emerald-500",
            result === false && "animate-shake border-rose-500",
          )}
        />
        {result === null && (
          <div className="grid grid-cols-[auto_auto_1fr] gap-2">
            <Button type="button" variant="outline" className="h-12 rounded-xl px-4" onClick={hint}>
              <Lightbulb /> {vi.session.hint}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-12 rounded-xl px-3"
              onClick={() => submit(true)}
            >
              {vi.session.skip}
            </Button>
            <Button type="submit" className="h-12 rounded-xl text-base font-semibold">
              {vi.session.check}
            </Button>
          </div>
        )}
      </form>

      {result !== null && (
        <FeedbackPanel correct={result} word={word} onContinue={onNext}>
          {diff && (
            <p className="mt-1 text-sm">
              <span className="text-muted-foreground">{vi.session.yourAnswer} </span>
              <span className="font-mono text-base tracking-wide">
                {diff.map((d, i) => (
                  <span
                    key={i}
                    className={
                      d.ok ? "" : "rounded bg-rose-200 text-rose-700 dark:bg-rose-900 dark:text-rose-200"
                    }
                  >
                    {d.char}
                  </span>
                ))}
              </span>
              <span className="text-muted-foreground"> · {vi.session.correctAnswer} </span>
              <span className="font-semibold">{target}</span>
            </p>
          )}
        </FeedbackPanel>
      )}
    </div>
  );
}
