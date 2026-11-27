"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/components/speech/speech-provider";
import { useHotkeys } from "@/components/study/use-hotkeys";
import { shuffle } from "@/lib/practice/answer";
import { hashString, seededRandom } from "@/lib/random";
import type { SessionWord } from "@/lib/practice/types";
import type { WordResult } from "@/lib/practice/session";
import { playSfx } from "@/lib/sfx";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

type Tile = { id: string; side: "term" | "meaning"; label: string };

/** Nối từ: bấm 1 ô từ + 1 ô nghĩa. Đúng thì mờ đi, sai thì rung. Cặp nối đúng ngay lần đầu → Nhớ, có sai → Khó. */
export function MatchTask({
  words,
  onPairResult,
  onDone,
}: {
  words: SessionWord[];
  onPairResult: (r: WordResult) => void;
  onDone: (results: WordResult[]) => void;
}) {
  const { say, soundEffects } = useSpeech();
  // Xáo trộn có seed để server và client giống nhau.
  const [terms, meanings] = useMemo<[Tile[], Tile[]]>(() => {
    const rnd = seededRandom(hashString(words.map((w) => w.id).join("|")));
    return [
      shuffle(
        words.map((w) => ({ id: w.id, side: "term" as const, label: w.term })),
        rnd,
      ),
      shuffle(
        words.map((w) => ({ id: w.id, side: "meaning" as const, label: w.meaningVi })),
        rnd,
      ),
    ];
  }, [words]);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string[]>([]);
  const mistakes = useRef(new Set<string>());
  const results = useRef<WordResult[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  const done = matched.size === words.length;

  useEffect(() => {
    startedAt.current = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (done) {
      setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
      if (soundEffects) playSfx("done");
    }
  }, [done, soundEffects]);

  function pick(tile: Tile) {
    if (matched.has(tile.id) || done) return;
    if (tile.side === "term") void say(tile.label);
    if (!selected || selected.side === tile.side) {
      setSelected(tile);
      return;
    }
    if (selected.id === tile.id) {
      const hadMistake = mistakes.current.has(tile.id);
      const r: WordResult = { wordId: tile.id, correct: true, grade: hadMistake ? 2 : 3 };
      results.current.push(r);
      onPairResult(r);
      setMatched((m) => new Set(m).add(tile.id));
      setSelected(null);
      if (soundEffects) playSfx("correct");
    } else {
      mistakes.current.add(selected.id);
      mistakes.current.add(tile.id);
      setWrong([selected.id + selected.side, tile.id + tile.side]);
      setSelected(null);
      if (soundEffects) playSfx("wrong");
      setTimeout(() => setWrong([]), 450);
    }
  }

  useHotkeys((e) => {
    if (done && e.key === "Enter") {
      e.preventDefault();
      onDone(results.current);
    }
  });

  const tileCls = (t: Tile) =>
    cn(
      "flex min-h-16 w-full items-center justify-center rounded-2xl border-2 px-3 py-2 text-center text-base font-medium transition-all break-words",
      matched.has(t.id)
        ? "animate-matched pointer-events-none border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40"
        : selected?.id === t.id && selected.side === t.side
          ? "border-primary bg-accent scale-[1.02] shadow-md"
          : "bg-card hover:border-primary/40 active:scale-[0.97]",
      wrong.includes(t.id + t.side) && "animate-shake border-rose-500 bg-rose-50 dark:bg-rose-950/40",
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground font-medium">{vi.session.matchTitle}</p>
        <span className="bg-muted inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold tabular-nums">
          <Timer className="size-4" /> {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">
          {terms.map((t) => (
            <button
              key={t.id}
              type="button"
              className={cn(tileCls(t), "font-semibold")}
              onClick={() => pick(t)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {meanings.map((t) => (
            <button
              key={t.id}
              type="button"
              className={cn(tileCls(t), "text-sm sm:text-base")}
              onClick={() => pick(t)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {done && (
        <div className="animate-task-in flex flex-col items-center gap-3 pt-2">
          <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
            {vi.session.matchDone(elapsed)}
          </p>
          <Button
            autoFocus
            className="h-12 rounded-xl px-10 text-base font-semibold"
            onClick={() => onDone(results.current)}
          >
            {vi.session.continue}
          </Button>
        </div>
      )}
    </div>
  );
}
