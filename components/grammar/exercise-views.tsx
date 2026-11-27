"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { splitErrorSentence } from "@/lib/grammar/grade";
import type { Exercise, ExerciseAnswer } from "@/lib/grammar/types";
import { hashString, seededRandom } from "@/lib/random";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export type ViewProps<T extends Exercise["type"]> = {
  ex: Extract<Exercise, { type: T }>;
  done: boolean; // đã trả lời → khoá thao tác, tô màu đáp án
  correct: boolean | null;
  onSubmit: (answer: ExerciseAnswer) => void;
};

/** Xáo có seed theo id bài tập để server và client render giống nhau. */
function seededOrder(n: number, seed: string): number[] {
  const rnd = seededRandom(hashString(seed));
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  // tránh trường hợp xáo xong vẫn y nguyên thứ tự đúng
  if (n > 1 && idx.every((v, i) => v === i)) idx.push(idx.shift()!);
  return idx;
}

function CheckButton({ disabled }: { disabled: boolean }) {
  return (
    <Button
      type="submit"
      disabled={disabled}
      className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-10"
    >
      {vi.grammar.check} <kbd className="ml-1 hidden text-xs opacity-70 sm:inline">↵</kbd>
    </Button>
  );
}

const inputCls =
  "bg-card focus-visible:ring-ring/50 h-14 w-full rounded-2xl border-2 px-4 text-lg outline-none focus-visible:ring-3 disabled:opacity-80";

// ───────── Trắc nghiệm ─────────
export function MultipleChoiceView({ ex, done, onSubmit }: ViewProps<"MULTIPLE_CHOICE">) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <PromptText text={ex.prompt} />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {ex.options.map((o, i) => {
          const isAnswer = o === ex.answer;
          const isPicked = o === picked;
          return (
            <button
              key={o}
              type="button"
              disabled={done}
              data-hotkey={i + 1}
              onClick={() => {
                setPicked(o);
                onSubmit(o);
              }}
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-medium transition-all",
                !done && "bg-card hover:border-primary/60 hover:bg-primary/5 active:scale-[0.99]",
                done && isAnswer && "border-emerald-500 bg-emerald-500/10",
                done && isPicked && !isAnswer && "animate-shake border-rose-500 bg-rose-500/10",
                done && !isAnswer && !isPicked && "opacity-60",
              )}
            >
              <kbd className="bg-muted text-muted-foreground grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold">
                {i + 1}
              </kbd>
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Câu đề có chỗ trống ___ được tô nổi. */
function PromptText({ text, fill }: { text: string; fill?: string }) {
  const parts = text.split("___");
  return (
    <p className="text-xl leading-relaxed font-medium sm:text-2xl">
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && (
            <span className="border-primary text-primary mx-1 inline-block min-w-16 border-b-2 px-1 text-center font-semibold">
              {fill || " "}
            </span>
          )}
        </span>
      ))}
    </p>
  );
}

// ───────── Điền vào chỗ trống ─────────
export function FillBlankView({ ex, done, correct, onSubmit }: ViewProps<"FILL_BLANK">) {
  const [value, setValue] = useState("");
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && value.trim()) onSubmit(value);
      }}
    >
      <PromptText text={ex.prompt} fill={value} />
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={done}
        placeholder={vi.grammar.typeHere}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className={cn(inputCls, done && (correct ? "border-emerald-500" : "border-rose-500"))}
      />
      {!done && <CheckButton disabled={!value.trim()} />}
    </form>
  );
}

// ───────── Viết lại câu ─────────
export function TransformView({ ex, done, correct, onSubmit }: ViewProps<"TRANSFORM">) {
  const [value, setValue] = useState(ex.options.start ? `${ex.options.start} ` : "");
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && value.trim()) onSubmit(value);
      }}
    >
      <p className="text-xl leading-relaxed font-medium sm:text-2xl">{ex.prompt}</p>
      <p className="bg-muted inline-block rounded-xl px-3 py-1.5 text-sm font-medium">
        → {ex.options.instruction}
      </p>
      <textarea
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        disabled={done}
        rows={2}
        placeholder={vi.grammar.rewriteHere}
        autoComplete="off"
        autoCapitalize="sentences"
        spellCheck={false}
        className={cn(
          inputCls,
          "h-auto min-h-20 py-3",
          done && (correct ? "border-emerald-500" : "border-rose-500"),
        )}
      />
      {!done && <CheckButton disabled={!value.trim() || value.trim() === ex.options.start?.trim()} />}
    </form>
  );
}

// ───────── Sắp xếp câu ─────────
export function WordOrderView({ ex, done, correct, onSubmit }: ViewProps<"WORD_ORDER">) {
  const [order] = useState(() => seededOrder(ex.options.length, ex.id));
  const [chosen, setChosen] = useState<number[]>([]); // chỉ số mảnh (theo thứ tự gốc)
  const complete = chosen.length === ex.options.length;

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && complete) onSubmit(chosen.map((i) => ex.options[i]));
      }}
    >
      {ex.prompt && <p className="text-muted-foreground text-lg">{ex.prompt}</p>}
      <div
        className={cn(
          "flex min-h-20 flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed p-3",
          done && (correct ? "border-emerald-500 bg-emerald-500/5" : "border-rose-500 bg-rose-500/5"),
        )}
        aria-live="polite"
      >
        {chosen.length === 0 && (
          <span className="text-muted-foreground self-center px-1 text-sm">{vi.grammar.tapPieces}</span>
        )}
        {chosen.map((i) => (
          <button
            key={i}
            type="button"
            disabled={done}
            onClick={() => setChosen((c) => c.filter((x) => x !== i))}
            className="bg-primary/10 border-primary/40 animate-task-in h-11 rounded-xl border px-3 text-base font-medium"
          >
            {ex.options[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {order.map((i) => {
          const used = chosen.includes(i);
          return (
            <button
              key={i}
              type="button"
              disabled={done || used}
              onClick={() => setChosen((c) => [...c, i])}
              className={cn(
                "bg-card h-11 rounded-xl border-2 px-3 text-base font-medium shadow-xs transition-all",
                used ? "invisible" : "hover:border-primary/60 active:scale-95",
              )}
            >
              {ex.options[i]}
            </button>
          );
        })}
      </div>
      {!done && (
        <div className="grid grid-cols-[auto_1fr] gap-2 sm:flex">
          <Button
            type="button"
            variant="ghost"
            className="h-12 rounded-xl"
            onClick={() => setChosen([])}
            disabled={!chosen.length}
          >
            <RotateCcw /> {vi.grammar.reset}
          </Button>
          <CheckButton disabled={!complete} />
        </div>
      )}
    </form>
  );
}

// ───────── Tìm và sửa lỗi ─────────
const LETTERS = ["A", "B", "C", "D"];
export function ErrorCorrectionView({ ex, done, correct, onSubmit }: ViewProps<"ERROR_CORRECTION">) {
  const segments = splitErrorSentence(ex.prompt);
  const [picked, setPicked] = useState<number | null>(null);
  const [fix, setFix] = useState("");

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && picked !== null && fix.trim()) onSubmit({ index: picked, fix });
      }}
    >
      <p className="text-muted-foreground text-sm">{vi.grammar.pickWrong}</p>
      <p className="text-xl leading-[2.4] font-medium sm:text-2xl">
        {segments.map((s, i) =>
          s.part === null ? (
            <span key={i}>{s.text}</span>
          ) : (
            <button
              key={i}
              type="button"
              disabled={done}
              onClick={() => {
                setPicked(s.part);
                setFix(s.text);
              }}
              className={cn(
                "relative mx-0.5 rounded-lg border-b-[3px] px-1.5 transition-colors",
                picked === s.part ? "border-primary bg-primary/15" : "hover:bg-muted border-current/40",
                done && s.part === ex.answer.index && "border-emerald-500 bg-emerald-500/15",
                done && picked === s.part && s.part !== ex.answer.index && "border-rose-500 bg-rose-500/15",
              )}
            >
              {s.text}
              <sup className="text-muted-foreground ml-0.5 text-[10px] font-bold">{LETTERS[s.part]}</sup>
            </button>
          ),
        )}
      </p>
      {picked !== null && (
        <input
          autoFocus
          value={fix}
          onChange={(e) => setFix(e.target.value)}
          disabled={done}
          placeholder={vi.grammar.fixPh}
          aria-label={vi.grammar.fixPh}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className={cn(inputCls, done && (correct ? "border-emerald-500" : "border-rose-500"))}
        />
      )}
      {!done && <CheckButton disabled={picked === null || !fix.trim()} />}
    </form>
  );
}

// ───────── Nối vế ─────────
const PAIR_COLORS = [
  "border-sky-500 bg-sky-500/10",
  "border-violet-500 bg-violet-500/10",
  "border-amber-500 bg-amber-500/10",
  "border-pink-500 bg-pink-500/10",
  "border-teal-500 bg-teal-500/10",
  "border-orange-500 bg-orange-500/10",
];
export function MatchView({ ex, done, onSubmit }: ViewProps<"MATCH">) {
  const n = ex.options.left.length;
  const [rightOrder] = useState(() => seededOrder(n, ex.id));
  const [pairs, setPairs] = useState<(number | null)[]>(() => Array(n).fill(null)); // trái i → phải (chỉ số gốc)
  const [activeLeft, setActiveLeft] = useState<number | null>(null);
  const complete = pairs.every((p) => p !== null);
  const leftOf = (r: number) => pairs.findIndex((p) => p === r);

  function pickRight(r: number) {
    if (done) return;
    const owner = leftOf(r);
    if (activeLeft === null) {
      if (owner >= 0) setPairs((p) => p.map((x, i) => (i === owner ? null : x)));
      return;
    }
    setPairs((p) => p.map((x, i) => (i === activeLeft ? r : x === r ? null : x)));
    setActiveLeft(null);
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && complete) onSubmit(pairs as number[]);
      }}
    >
      <p className="text-muted-foreground text-sm">{ex.prompt || vi.grammar.matchHint}</p>
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="space-y-2">
          {ex.options.left.map((l, i) => {
            const paired = pairs[i] !== null;
            const right = pairs[i];
            return (
              <button
                key={i}
                type="button"
                disabled={done}
                onClick={() => setActiveLeft(activeLeft === i ? null : i)}
                className={cn(
                  "flex min-h-14 w-full items-center rounded-2xl border-2 px-3 py-2 text-left text-sm font-medium transition-all sm:text-base",
                  activeLeft === i
                    ? "border-primary bg-primary/10 ring-primary/30 ring-3"
                    : paired
                      ? PAIR_COLORS[i % 6]
                      : "bg-card",
                  done &&
                    (right === i ? "border-emerald-500 bg-emerald-500/10" : "border-rose-500 bg-rose-500/10"),
                )}
              >
                {l}
              </button>
            );
          })}
        </div>
        <div className="space-y-2">
          {rightOrder.map((r) => {
            const owner = leftOf(r);
            return (
              <button
                key={r}
                type="button"
                disabled={done}
                onClick={() => pickRight(r)}
                className={cn(
                  "flex min-h-14 w-full items-center rounded-2xl border-2 px-3 py-2 text-left text-sm font-medium transition-all sm:text-base",
                  owner >= 0 ? PAIR_COLORS[owner % 6] : "bg-card hover:border-primary/50",
                  done &&
                    owner >= 0 &&
                    (owner === r ? "border-emerald-500 bg-emerald-500/10" : "border-rose-500 bg-rose-500/10"),
                )}
              >
                {ex.options.right[r]}
              </button>
            );
          })}
        </div>
      </div>
      {!done && <CheckButton disabled={!complete} />}
    </form>
  );
}

export function ExerciseView(props: {
  ex: Exercise;
  done: boolean;
  correct: boolean | null;
  onSubmit: (a: ExerciseAnswer) => void;
}) {
  const { ex, ...rest } = props;
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
      return <MultipleChoiceView ex={ex} {...rest} />;
    case "FILL_BLANK":
      return <FillBlankView ex={ex} {...rest} />;
    case "TRANSFORM":
      return <TransformView ex={ex} {...rest} />;
    case "WORD_ORDER":
      return <WordOrderView ex={ex} {...rest} />;
    case "ERROR_CORRECTION":
      return <ErrorCorrectionView ex={ex} {...rest} />;
    case "MATCH":
      return <MatchView ex={ex} {...rest} />;
  }
}
