"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, RotateCcw, Trophy, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SessionHeader } from "@/components/study/session-header";
import { useHotkeys } from "@/components/study/use-hotkeys";
import { useSpeech } from "@/components/speech/speech-provider";
import { ExerciseView } from "@/components/grammar/exercise-views";
import { correctAnswerText, gradeExercise } from "@/lib/grammar/grade";
import { PASS_SCORE, scorePercent } from "@/lib/grammar/progress";
import type { Exercise, ExerciseAnswer } from "@/lib/grammar/types";
import { finishGrammarSession, recordGrammarAnswer, type FinishResult } from "@/lib/actions/grammar";
import { playSfx } from "@/lib/sfx";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export type SessionItem = Exercise & { topicTitle?: string };
type Result = { item: SessionItem; answer: ExerciseAnswer; correct: boolean };

function answerText(item: SessionItem, a: ExerciseAnswer): string {
  if (typeof a === "string") return a;
  if (Array.isArray(a)) {
    if (item.type === "MATCH")
      return (a as number[]).map((r, i) => `${item.options.left[i]} ${item.options.right[r]}`).join(" · ");
    return (a as string[]).join(" ");
  }
  return a.fix;
}

function Feedback({ result, onContinue }: { result: Result; onContinue: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const id = setTimeout(() => btn.current?.focus(), 80);
    return () => clearTimeout(id);
  }, []);
  const ok = result.correct;
  return (
    <div
      role="status"
      className={cn(
        "animate-slide-up fixed inset-x-0 bottom-0 z-40 max-h-[60dvh] overflow-y-auto border-t pb-[env(safe-area-inset-bottom)]",
        ok
          ? "border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/90"
          : "border-rose-500/30 bg-rose-50 dark:bg-rose-950/90",
      )}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1">
          <p
            className={cn(
              "flex items-center gap-2 text-lg font-bold",
              ok ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300",
            )}
          >
            {ok ? <CheckCircle2 className="size-6" /> : <XCircle className="size-6" />}
            {ok ? vi.grammar.correct : vi.grammar.wrong}
          </p>
          {!ok && (
            <p className="text-sm">
              <span className="text-muted-foreground">{vi.grammar.answer}: </span>
              <span className="font-semibold">{correctAnswerText(result.item)}</span>
            </p>
          )}
          <p className="text-foreground/85 text-sm leading-relaxed">
            <span className="font-semibold">💡 {vi.grammar.explanation}: </span>
            {result.item.explanation}
          </p>
        </div>
        <Button
          ref={btn}
          onClick={onContinue}
          className={cn(
            "h-12 shrink-0 rounded-xl px-8 text-base font-semibold",
            ok ? "bg-emerald-600 hover:bg-emerald-600/90" : "bg-rose-600 text-white hover:bg-rose-600/90",
          )}
        >
          {vi.grammar.continue2} <kbd className="ml-1 hidden text-xs opacity-70 sm:inline">↵</kbd>
        </Button>
      </div>
    </div>
  );
}

/** Một lượt làm bài ngữ pháp: phản hồi ngay từng câu, tổng kết điểm và làm lại câu sai. */
export function GrammarSession({
  items: initial,
  mode,
  topicId,
  title,
  exitHref,
  lessonHref,
}: {
  items: SessionItem[];
  mode: "topic" | "review";
  topicId?: string;
  title: string;
  exitHref: string;
  lessonHref?: string;
}) {
  const { soundEffects } = useSpeech();
  const [items, setItems] = useState(initial);
  const [round, setRound] = useState(0); // 0 = lượt chính, >0 = làm lại câu sai
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [current, setCurrent] = useState<Result | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [summary, setSummary] = useState<{
    correct: number;
    total: number;
    server: FinishResult | null;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const item = items[index];

  function submit(answer: ExerciseAnswer) {
    if (current || !item) return;
    const correct = gradeExercise(item, answer);
    if (soundEffects) playSfx(correct ? "correct" : "wrong");
    const r = { item, answer, correct };
    setCurrent(r);
    setResults((rs) => [...rs, r]);
    void recordGrammarAnswer({ exerciseId: item.id, answer }).then((res) => {
      if (!res.ok) toast.error(vi.grammar.saveError);
    });
  }

  async function next() {
    if (!current) return;
    setCurrent(null);
    if (index + 1 < items.length) {
      setIndex(index + 1);
      return;
    }
    const all = results;
    const correct = all.filter((r) => r.correct).length;
    setSummary({ correct, total: all.length, server: null });
    if (soundEffects) playSfx("done");
    setSaving(true);
    const res = await finishGrammarSession({
      mode: round > 0 ? "retry" : mode,
      topicId,
      results: all.map((r) => ({ exerciseId: r.item.id, answer: r.answer })),
      seconds: Math.round((Date.now() - startedAt) / 1000),
    });
    setSaving(false);
    if (!res.ok) toast.error(vi.grammar.saveError);
    setSummary({ correct, total: all.length, server: res });
  }

  function retryWrong() {
    const wrong = results.filter((r) => !r.correct).map((r) => r.item);
    setItems(wrong);
    setResults([]);
    setIndex(0);
    setRound((n) => n + 1);
    setSummary(null);
    setStartedAt(Date.now());
  }

  useHotkeys((e) => {
    if (summary || current || item?.type !== "MULTIPLE_CHOICE") return;
    if (/^[1-4]$/.test(e.key)) {
      document.querySelector<HTMLButtonElement>(`[data-hotkey="${e.key}"]`)?.click();
    }
  });

  if (summary) {
    const score = scorePercent(summary.correct, summary.total);
    const wrong = results.filter((r) => !r.correct);
    const topic = summary.server?.ok ? summary.server.topics[0] : undefined;
    const message =
      round > 0
        ? null
        : topic?.status === "MASTERED" && mode === "topic"
          ? vi.grammar.masteredNow
          : score >= PASS_SCORE
            ? vi.grammar.passOnce
            : vi.grammar.keepGoing;
    return (
      <>
        <SessionHeader progress={1} exitHref={exitHref} confirmExit={false} />
        <main className="animate-task-in mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-4 py-8 text-center">
          <div
            className={cn(
              "grid size-28 place-items-center rounded-full text-white shadow-xl",
              score >= PASS_SCORE
                ? "bg-gradient-to-br from-emerald-400 to-teal-600"
                : "bg-gradient-to-br from-amber-300 to-orange-500",
            )}
          >
            <div>
              <Trophy className="mx-auto size-8" />
              <p className="text-2xl font-black tabular-nums">{score}%</p>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{vi.grammar.summaryTitle}</h1>
            <p className="text-muted-foreground mt-1">{title}</p>
            <p className="mt-2 font-medium">{vi.grammar.correctCount(summary.correct, summary.total)}</p>
            {message && !saving && <p className="text-primary mt-2 text-sm font-semibold">{message}</p>}
          </div>

          {wrong.length > 0 && (
            <div className="w-full text-left">
              <h2 className="mb-2 font-semibold">{vi.grammar.wrongList}</h2>
              <ul className="bg-card divide-y rounded-2xl border">
                {wrong.map((r) => (
                  <li key={r.item.id} className="space-y-1 p-4 text-sm">
                    {r.item.topicTitle && (
                      <p className="text-muted-foreground text-xs">
                        {vi.grammar.fromTopic(r.item.topicTitle)}
                      </p>
                    )}
                    <p className="font-medium">{r.item.prompt.replace(/\[|\]/g, "")}</p>
                    <p className="text-rose-600 dark:text-rose-400">
                      ✗ {vi.grammar.yourAnswer}: {answerText(r.item, r.answer)}
                    </p>
                    <p className="text-emerald-600 dark:text-emerald-400">✓ {correctAnswerText(r.item)}</p>
                    <p className="text-muted-foreground">{r.item.explanation}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            {wrong.length > 0 && (
              <Button onClick={retryWrong} className="h-12 rounded-xl px-6 text-base font-semibold">
                <RotateCcw /> {vi.grammar.retryWrong(wrong.length)}
              </Button>
            )}
            {lessonHref && (
              <Button
                asChild
                variant={wrong.length ? "outline" : "default"}
                className="h-12 rounded-xl px-6 text-base"
              >
                <Link href={lessonHref}>{vi.grammar.backToLesson}</Link>
              </Button>
            )}
            <Button asChild variant="outline" className="h-12 rounded-xl px-6 text-base">
              <Link href="/grammar">{vi.grammar.toList}</Link>
            </Button>
          </div>
        </main>
      </>
    );
  }

  if (!item) return null;
  return (
    <>
      <SessionHeader
        progress={(index + (current ? 1 : 0)) / items.length}
        label={vi.grammar.question(index + 1, items.length)}
        exitHref={exitHref}
        confirmExit={results.length > 0}
      />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-48">
        <div key={`${round}-${item.id}`} className="animate-task-in space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase">
              {vi.grammar.instruction[item.type]}
            </span>
            {item.topicTitle && <span className="text-muted-foreground text-xs">{item.topicTitle}</span>}
          </div>
          <ExerciseView
            ex={item}
            done={current !== null}
            correct={current?.correct ?? null}
            onSubmit={submit}
          />
        </div>
      </main>
      {current && <Feedback result={current} onContinue={() => void next()} />}
    </>
  );
}
