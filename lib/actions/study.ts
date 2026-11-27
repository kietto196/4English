"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { dayKey } from "@/lib/date";
import { applyPracticeResult, markKnown, newCard, schedule, type Grade, type SrsCard } from "@/lib/srs";
import type { CardSnapshot } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";

const answerSchema = z.object({
  wordId: z.string().min(1).max(64),
  mode: z.string().regex(/^(flashcard|quiz|match|typing|dictation|cloze|sentence|known|game:[a-z-]+)$/),
  grade: z.number().int().min(1).max(4),
  correct: z.boolean(),
  durationMs: z.number().int().min(0).max(3_600_000).optional(),
  context: z.enum(["learn", "review", "practice", "game"]),
});
export type AnswerInput = z.infer<typeof answerSchema>;

export type AnswerResult = { ok: true; card: CardSnapshot | null } | { ok: false; error: string };

function snapshot(c: SrsCard): CardSnapshot {
  return {
    state: c.state,
    step: c.step,
    ease: c.ease,
    intervalDays: c.intervalDays,
    dueAt: c.dueAt.toISOString(),
    reps: c.reps,
    lapses: c.lapses,
  };
}

/**
 * Ghi một câu trả lời: cập nhật SRS (tuỳ ngữ cảnh), ghi ReviewLog và cộng DailyStat.
 * Gọi sau MỖI câu trả lời để thoát giữa chừng không mất tiến độ.
 */
export async function recordAnswer(input: AnswerInput): Promise<AnswerResult> {
  const user = await requireUser();
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };
  const { wordId, mode, correct, durationMs, context } = parsed.data;
  const grade = parsed.data.grade as Grade;

  const word = await db.word.findFirst({
    where: { id: wordId, deck: { OR: [{ ownerId: null }, { ownerId: user.id }] } },
    select: { id: true, cardProgress: { where: { userId: user.id } } },
  });
  if (!word) return { ok: false, error: vi.common.notFound };

  const now = new Date();
  const row = word.cardProgress[0];
  const current: SrsCard = row
    ? {
        state: row.state as SrsCard["state"],
        step: row.step,
        ease: row.ease,
        intervalDays: row.intervalDays,
        dueAt: row.dueAt,
        reps: row.reps,
        lapses: row.lapses,
        lastReviewedAt: row.lastReviewedAt,
      }
    : newCard(now);

  let next: SrsCard | null;
  if (mode === "known") next = markKnown(current, now);
  else if (context === "learn" || context === "review") next = schedule(current, grade, now);
  else next = applyPracticeResult(current, grade, now, { skipNew: context === "game" });

  const wasNew = current.state === "NEW";
  const becameLearned = wasNew && next !== null && next.state !== "NEW";
  const seconds = Math.min(60, Math.round((durationMs ?? 0) / 1000));
  const date = dayKey(now, user.timezone);
  const inc = {
    total: 1,
    correct: correct ? 1 : 0,
    newLearned: becameLearned ? 1 : 0,
    reviewed: wasNew ? 0 : 1,
    secondsStudied: seconds,
  };

  const progressData = next && {
    state: next.state,
    step: next.step,
    ease: next.ease,
    intervalDays: next.intervalDays,
    dueAt: next.dueAt,
    reps: next.reps,
    lapses: next.lapses,
    lastReviewedAt: next.lastReviewedAt,
  };

  await db.$transaction([
    ...(progressData
      ? [
          db.cardProgress.upsert({
            where: { userId_wordId: { userId: user.id, wordId } },
            create: { userId: user.id, wordId, ...progressData },
            update: progressData,
          }),
        ]
      : []),
    db.reviewLog.create({
      data: { userId: user.id, wordId, mode, grade, correct, durationMs: durationMs ?? null },
    }),
    db.dailyStat.upsert({
      where: { userId_date: { userId: user.id, date } },
      create: { userId: user.id, date, ...inc },
      update: {
        total: { increment: inc.total },
        correct: { increment: inc.correct },
        newLearned: { increment: inc.newLearned },
        reviewed: { increment: inc.reviewed },
        secondsStudied: { increment: inc.secondsStudied },
      },
    }),
  ]);

  return { ok: true, card: next ? snapshot(next) : null };
}
