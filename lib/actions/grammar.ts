"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { dayKey } from "@/lib/date";
import { gradeExercise } from "@/lib/grammar/grade";
import { exerciseAnswerSchema, toExercise, type ExerciseAnswer } from "@/lib/grammar/types";
import {
  applyTopicResult,
  emptyProgress,
  isDue,
  scorePercent,
  type GrammarStatus,
  type TopicProgress,
} from "@/lib/grammar/progress";
import { vi } from "@/lib/i18n/vi";

const answerInput = z.object({ exerciseId: z.string().min(1).max(64), answer: exerciseAnswerSchema });

/** Ghi một câu trả lời (chấm lại ở server). Gọi sau mỗi câu để thoát giữa chừng không mất dữ liệu. */
export async function recordGrammarAnswer(input: {
  exerciseId: string;
  answer: ExerciseAnswer;
}): Promise<{ ok: true; correct: boolean } | { ok: false; error: string }> {
  const user = await requireUser();
  const parsed = answerInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };
  const row = await db.grammarExercise.findUnique({ where: { id: parsed.data.exerciseId } });
  const ex = row && toExercise(row);
  if (!ex) return { ok: false, error: vi.common.notFound };
  const correct = gradeExercise(ex, parsed.data.answer as ExerciseAnswer);
  await db.grammarAttempt.create({
    data: { userId: user.id, exerciseId: ex.id, correct, answer: parsed.data.answer },
  });
  return { ok: true, correct };
}

const finishInput = z.object({
  mode: z.enum(["topic", "review", "retry"]),
  topicId: z.string().max(64).optional(),
  results: z.array(answerInput).min(1).max(30),
  seconds: z.number().int().min(0).max(7200),
});

export type FinishResult =
  | { ok: true; score: number; topics: { title: string; status: GrammarStatus; score: number }[] }
  | { ok: false; error: string };

/**
 * Kết thúc một lượt: chấm lại toàn bộ ở server, cập nhật tiến độ chủ đề và DailyStat.
 * - topic: tính điểm cho chủ đề đang học.
 * - review: chấm riêng từng chủ đề đến hạn có ≥ 3 câu trong lượt.
 * - retry (làm lại câu sai): không đổi tiến độ chủ đề.
 */
export async function finishGrammarSession(input: z.input<typeof finishInput>): Promise<FinishResult> {
  const user = await requireUser();
  const parsed = finishInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };
  const { mode, topicId, results, seconds } = parsed.data;

  const rows = await db.grammarExercise.findMany({
    where: { id: { in: results.map((r) => r.exerciseId) } },
    include: { topic: { select: { id: true, title: true } } },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const graded = results.flatMap((r) => {
    const row = byId.get(r.exerciseId);
    const ex = row && toExercise(row);
    return ex && row ? [{ topic: row.topic, correct: gradeExercise(ex, r.answer as ExerciseAnswer) }] : [];
  });
  if (!graded.length) return { ok: false, error: vi.common.notFound };
  const score = scorePercent(graded.filter((g) => g.correct).length, graded.length);

  // Gom theo chủ đề cần cập nhật tiến độ.
  const groups = new Map<string, { title: string; correct: number; total: number }>();
  if (mode !== "retry") {
    for (const g of graded) {
      if (mode === "topic" && g.topic.id !== topicId) continue;
      const cur = groups.get(g.topic.id) ?? { title: g.topic.title, correct: 0, total: 0 };
      cur.total++;
      if (g.correct) cur.correct++;
      groups.set(g.topic.id, cur);
    }
  }

  const now = new Date();
  const existing = await db.grammarProgress.findMany({
    where: { userId: user.id, topicId: { in: [...groups.keys()] } },
  });
  const prevMap = new Map(existing.map((p) => [p.topicId, p]));
  const updates: { topicId: string; title: string; next: TopicProgress; score: number }[] = [];
  for (const [id, g] of groups) {
    const row = prevMap.get(id);
    const prev: TopicProgress = row ? { ...row, status: row.status as GrammarStatus } : emptyProgress();
    // Lượt ôn chỉ chấm chủ đề đang đến hạn và có đủ câu để đánh giá.
    if (mode === "review" && (!isDue(prev, now) || g.total < 3)) continue;
    const s = scorePercent(g.correct, g.total);
    updates.push({ topicId: id, title: g.title, next: applyTopicResult(prev, s, now), score: s });
  }

  const date = dayKey(now, user.timezone);
  await db.$transaction([
    ...updates.map(({ topicId: id, next }) => {
      const data = {
        status: next.status,
        bestScore: next.bestScore,
        lastScore: next.lastScore,
        passStreak: next.passStreak,
        reviewStage: next.reviewStage,
        attempts: next.attempts,
        dueAt: next.dueAt,
        lastStudiedAt: next.lastStudiedAt,
      };
      return db.grammarProgress.upsert({
        where: { userId_topicId: { userId: user.id, topicId: id } },
        create: { userId: user.id, topicId: id, ...data },
        update: data,
      });
    }),
    db.dailyStat.upsert({
      where: { userId_date: { userId: user.id, date } },
      create: { userId: user.id, date, grammarDone: 1, secondsStudied: Math.min(seconds, 3600) },
      update: { grammarDone: { increment: 1 }, secondsStudied: { increment: Math.min(seconds, 3600) } },
    }),
  ]);

  revalidatePath("/grammar", "layout");
  revalidatePath("/dashboard");
  return {
    ok: true,
    score,
    topics: updates.map((u) => ({ title: u.title, status: u.next.status, score: u.score })),
  };
}
