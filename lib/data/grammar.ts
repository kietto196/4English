import "server-only";
import { db } from "@/lib/db";
import { toExercise, type Exercise, type GrammarGoal } from "@/lib/grammar/types";
import {
  emptyProgress,
  isDue,
  SESSION_SIZE,
  type GrammarStatus,
  type TopicProgress,
} from "@/lib/grammar/progress";

export type TopicCard = {
  id: string;
  slug: string;
  title: string;
  titleEn: string | null;
  level: string;
  stage: number;
  category: string;
  goals: GrammarGoal[];
  summary: string;
  exerciseCount: number;
  status: GrammarStatus;
  bestScore: number;
  due: boolean;
};

const toProgress = (row: {
  status: string;
  bestScore: number;
  lastScore: number;
  passStreak: number;
  reviewStage: number;
  attempts: number;
  dueAt: Date | null;
  lastStudiedAt: Date | null;
}): TopicProgress => ({ ...row, status: row.status as GrammarStatus });

/** Danh sách chủ đề kèm trạng thái học của người dùng, sắp theo cấp độ và thứ tự. */
export async function getGrammarOverview(userId: string, now = new Date()): Promise<TopicCard[]> {
  const topics = await db.grammarTopic.findMany({
    orderBy: [{ stage: "asc" }, { order: "asc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      titleEn: true,
      level: true,
      stage: true,
      category: true,
      goals: true,
      summary: true,
      _count: { select: { exercises: true } },
      progress: { where: { userId } },
    },
  });
  return topics.map((t) => {
    const p = t.progress[0] ? toProgress(t.progress[0]) : emptyProgress();
    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      titleEn: t.titleEn,
      level: t.level,
      stage: t.stage,
      category: t.category,
      goals: t.goals as GrammarGoal[],
      summary: t.summary,
      exerciseCount: t._count.exercises,
      status: p.status,
      bestScore: p.bestScore,
      due: isDue(p, now),
    };
  });
}

/** Bài học + tiến độ + bài trước/sau (theo thứ tự lộ trình). */
export async function getTopicPage(slug: string, userId: string) {
  const topic = await db.grammarTopic.findUnique({
    where: { slug },
    include: { progress: { where: { userId } }, _count: { select: { exercises: true } } },
  });
  if (!topic) return null;
  const all = await db.grammarTopic.findMany({
    orderBy: [{ stage: "asc" }, { order: "asc" }],
    select: { slug: true, title: true },
  });
  const i = all.findIndex((t) => t.slug === slug);
  return {
    topic,
    progress: topic.progress[0] ? toProgress(topic.progress[0]) : emptyProgress(),
    prev: all[i - 1] ?? null,
    next: all[i + 1] ?? null,
  };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Lần làm gần nhất của từng bài tập (đúng/sai) của người dùng. */
async function lastResults(userId: string, exerciseIds: string[]): Promise<Map<string, boolean>> {
  if (!exerciseIds.length) return new Map();
  const rows = await db.grammarAttempt.findMany({
    where: { userId, exerciseId: { in: exerciseIds } },
    orderBy: { createdAt: "desc" },
    select: { exerciseId: true, correct: true },
  });
  const map = new Map<string, boolean>();
  for (const r of rows) if (!map.has(r.exerciseId)) map.set(r.exerciseId, r.correct);
  return map;
}

/** 10 câu ngẫu nhiên của chủ đề, ưu tiên câu chưa làm hoặc lần trước làm sai. */
export async function getTopicPractice(
  topicId: string,
  userId: string,
  size = SESSION_SIZE,
): Promise<Exercise[]> {
  const rows = await db.grammarExercise.findMany({ where: { topicId } });
  const last = await lastResults(
    userId,
    rows.map((r) => r.id),
  );
  const picked = shuffle(rows)
    .sort((a, b) => Number(last.get(a.id) === true) - Number(last.get(b.id) === true))
    .slice(0, size);
  return shuffle(picked)
    .map(toExercise)
    .filter((e): e is Exercise => e !== null);
}

export type ReviewItem = Exercise & { topicTitle: string; topicSlug: string };

/**
 * Ôn ngữ pháp: tối đa 3 chủ đề đến hạn (4 câu mỗi chủ đề) + các câu lần gần nhất làm sai, tổng tối đa 15 câu.
 */
export async function getGrammarReview(userId: string, now = new Date()) {
  const dueTopics = await db.grammarProgress.findMany({
    where: { userId, status: "MASTERED", dueAt: { lte: now } },
    orderBy: { dueAt: "asc" },
    take: 3,
    select: { topic: { select: { id: true, title: true, slug: true, exercises: true } } },
  });

  const items: ReviewItem[] = [];
  for (const { topic } of dueTopics) {
    for (const row of shuffle(topic.exercises).slice(0, 4)) {
      const e = toExercise(row);
      if (e) items.push({ ...e, topicTitle: topic.title, topicSlug: topic.slug });
    }
  }

  // Câu hay sai: lần làm gần nhất là sai.
  const wrong = await db.$queryRaw<{ exerciseId: string }[]>`
    SELECT "exerciseId" FROM (
      SELECT DISTINCT ON ("exerciseId") "exerciseId", correct, "createdAt"
      FROM "GrammarAttempt" WHERE "userId" = ${userId}
      ORDER BY "exerciseId", "createdAt" DESC
    ) t WHERE correct = false ORDER BY "createdAt" DESC LIMIT 30`;
  const taken = new Set(items.map((i) => i.id));
  const wrongIds = wrong.map((w) => w.exerciseId).filter((id) => !taken.has(id));
  if (wrongIds.length && items.length < 15) {
    const rows = await db.grammarExercise.findMany({
      where: { id: { in: wrongIds } },
      include: { topic: { select: { title: true, slug: true } } },
    });
    for (const row of shuffle(rows).slice(0, 15 - items.length)) {
      const e = toExercise(row);
      if (e) items.push({ ...e, topicTitle: row.topic.title, topicSlug: row.topic.slug });
    }
  }
  return { items: shuffle(items), dueTopicCount: dueTopics.length };
}

/** Số liệu nhỏ cho dashboard / trang ngữ pháp: số chủ đề đến hạn, câu sai cần ôn, chủ đề nên học tiếp. */
export async function getGrammarSuggestion(userId: string, now = new Date()) {
  const [due, next] = await Promise.all([
    db.grammarProgress.count({ where: { userId, status: "MASTERED", dueAt: { lte: now } } }),
    db.grammarTopic.findFirst({
      where: { progress: { none: { userId, status: "MASTERED" } } },
      orderBy: [{ stage: "asc" }, { order: "asc" }],
      select: {
        slug: true,
        title: true,
        level: true,
        progress: { where: { userId }, select: { status: true } },
      },
    }),
  ]);
  return {
    due,
    next: next
      ? { slug: next.slug, title: next.title, level: next.level, started: next.progress.length > 0 }
      : null,
  };
}
