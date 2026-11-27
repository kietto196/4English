"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { SessionHeader } from "@/components/study/session-header";
import { IntroCard } from "@/components/study/intro-card";
import { SessionSummary, type SummaryAction } from "@/components/study/session-summary";
import { FlashcardTask } from "@/components/study/tasks/flashcard-task";
import { QuizTask } from "@/components/study/tasks/quiz-task";
import { InputTask } from "@/components/study/tasks/input-task";
import { MatchTask } from "@/components/study/tasks/match-task";
import { useSpeech } from "@/components/speech/speech-provider";
import { recordAnswer } from "@/lib/actions/study";
import { gradeFromResult, type Grade } from "@/lib/srs";
import { StudyEngine, type WordResult } from "@/lib/practice/session";
import type { PoolWord, PracticeMode, SessionWord, StudyContext } from "@/lib/practice/types";
import { playSfx } from "@/lib/sfx";
import { prefetchAudio } from "@/lib/tts/speech";
import { hashString, seededRandom } from "@/lib/random";
import { vi } from "@/lib/i18n/vi";

type Props = {
  context: Exclude<StudyContext, "game">;
  mode: PracticeMode;
  words: SessionWord[];
  pool: PoolWord[];
  exitHref: string;
  summaryTitle: string;
  actions: SummaryAction[];
};

export function StudySession({ context, mode, words, pool, exitHref, summaryTitle, actions }: Props) {
  const { soundEffects, accent } = useSpeech();
  // Tải trước bản ghi âm người thật của các từ trong phiên để bấm 🔊 là phát ngay.
  useEffect(() => {
    void prefetchAudio(
      words.map((w) => w.term),
      accent,
    );
  }, [words, accent]);
  // Bộ máy phiên là một object có trạng thái; mỗi lần thay đổi ta tăng `version` để render lại.
  const [engine] = useState(
    () =>
      new StudyEngine({
        kind: context === "learn" ? "learn" : context,
        mode: context === "learn" ? "mixed" : mode,
        words,
        pool,
        // seed theo danh sách từ: server và client xáo trộn giống hệt nhau (tránh lỗi hydration)
        random: seededRandom(hashString(words.map((w) => w.id).join(","))),
      }),
  );
  const [, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);

  // Phiên học mới: bước làm quen trước.
  const [introIndex, setIntroIndex] = useState(context === "learn" ? 0 : -1);
  const [introWords, setIntroWords] = useState(words);
  /** Kết quả câu vừa trả lời, chờ người dùng bấm "Tiếp tục". */
  const [pending, setPending] = useState<WordResult | null>(null);

  // Chỉ dùng trong event handler (không đọc khi render).
  const saveChain = useRef(Promise.resolve());
  const errorShown = useRef(false);

  function save(wordId: string, modeName: string, grade: Grade, correct: boolean, durationMs?: number) {
    saveChain.current = saveChain.current.then(async () => {
      try {
        const res = await recordAnswer({ wordId, mode: modeName, grade, correct, durationMs, context });
        if (!res.ok) throw new Error(res.error);
        if (res.card) engine.nextCards.set(wordId, res.card);
      } catch {
        if (!errorShown.current) {
          errorShown.current = true;
          toast.error(vi.session.saveError);
        }
      }
    });
  }

  function feedbackSound(correct: boolean) {
    if (soundEffects) playSfx(correct ? "correct" : "wrong");
  }

  function submit(results: WordResult[]) {
    setPending(null);
    engine.submit(results);
    bump();
  }

  // ── Bước làm quen ──
  if (introIndex >= 0 && introIndex < introWords.length) {
    const w = introWords[introIndex];
    return (
      <>
        <SessionHeader
          progress={introIndex / Math.max(1, introWords.length) / 3}
          label={vi.session.introProgress(introIndex + 1, introWords.length)}
          exitHref={exitHref}
          confirmExit
        />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-40">
          <div key={w.id} className="animate-task-in">
            <IntroCard
              word={w}
              onNext={() => setIntroIndex((i) => i + 1)}
              onKnown={() => {
                save(w.id, "known", 4, true);
                engine.removeWord(w.id);
                setIntroWords((ws) => ws.filter((x) => x.id !== w.id));
              }}
            />
          </div>
        </main>
      </>
    );
  }

  // ── Tổng kết ──
  if (engine.finished) {
    const accuracy = engine.answers ? Math.round((engine.correctAnswers / engine.answers) * 100) : 100;
    return (
      <>
        <SessionHeader progress={1} exitHref={exitHref} confirmExit={false} />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16">
          <SessionSummary
            title={summaryTitle}
            wordCount={engine.words.size}
            accuracy={accuracy}
            seconds={engine.elapsedSeconds}
            hardWords={engine.hardWords()}
            nextCards={engine.nextCards}
            actions={actions}
          />
        </main>
      </>
    );
  }

  // ── Câu hỏi hiện tại ──
  const task = engine.current!;
  const continueWithPending = () => pending && submit([pending]);

  let body: React.ReactNode;
  if (task.kind === "flashcard") {
    const w = engine.words.get(task.wordId)!;
    body = (
      <FlashcardTask
        word={w}
        showForecast={context !== "practice"}
        onGrade={(grade) => {
          save(w.id, "flashcard", grade, grade >= 2);
          submit([{ wordId: w.id, correct: grade >= 2, grade }]);
        }}
      />
    );
  } else if (task.kind === "quiz") {
    const w = engine.words.get(task.wordId)!;
    body = (
      <QuizTask
        word={w}
        dir={task.dir}
        options={task.options}
        onAnswer={(correct, durationMs) => {
          feedbackSound(correct);
          const grade = gradeFromResult({ correct, durationMs });
          setPending({ wordId: w.id, correct, grade });
          save(w.id, "quiz", grade, correct, durationMs);
        }}
        onNext={continueWithPending}
      />
    );
  } else if (task.kind === "match") {
    const ws = task.wordIds.map((id) => engine.words.get(id)).filter((w): w is SessionWord => Boolean(w));
    body = (
      <MatchTask
        words={ws}
        onPairResult={(r) => save(r.wordId, "match", r.grade, r.correct)}
        onDone={(results) => submit(results)}
      />
    );
  } else {
    const w = engine.words.get(task.wordId)!;
    const kind = task.kind;
    body = (
      <InputTask
        word={w}
        variant={kind}
        cloze={task.kind === "cloze" ? task.cloze : undefined}
        onAnswer={({ correct, usedHint, durationMs }) => {
          feedbackSound(correct);
          const grade = gradeFromResult({ correct, usedHint, durationMs, fastEligible: kind !== "cloze" });
          setPending({ wordId: w.id, correct, grade });
          save(w.id, kind, grade, correct, durationMs);
        }}
        onNext={continueWithPending}
      />
    );
  }

  const introShare = context === "learn" ? 1 / 3 : 0;
  const doneCount = engine.done.length;
  return (
    <>
      <SessionHeader
        progress={introShare + engine.progress * (1 - introShare)}
        label={vi.session.progress(doneCount, doneCount + engine.queue.length)}
        exitHref={exitHref}
        confirmExit
      />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-48">
        <div key={task.key} className="animate-task-in">
          {body}
        </div>
      </main>
    </>
  );
}
