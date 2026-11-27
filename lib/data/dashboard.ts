import "server-only";
import { db } from "@/lib/db";
import { dayKey } from "@/lib/date";
import { MASTERED_INTERVAL_DAYS } from "@/lib/srs/level";

export async function getDashboard(userId: string, timezone: string) {
  const now = new Date();
  const today = dayKey(now, timezone);
  const weekAgo = dayKey(new Date(now.getTime() - 6 * 86_400_000), timezone);

  const [learned, mastered, due, todayStat, week] = await Promise.all([
    db.cardProgress.count({ where: { userId, state: { not: "NEW" } } }),
    db.cardProgress.count({
      where: { userId, state: "REVIEW", intervalDays: { gte: MASTERED_INTERVAL_DAYS } },
    }),
    db.cardProgress.count({
      where: { userId, state: { not: "NEW" }, suspended: false, dueAt: { lte: now } },
    }),
    db.dailyStat.findUnique({ where: { userId_date: { userId, date: today } } }),
    db.dailyStat.aggregate({
      where: { userId, date: { gte: weekAgo, lte: today } },
      _sum: { correct: true, total: true },
    }),
  ]);
  const total = week._sum.total ?? 0;
  return {
    learned,
    mastered,
    due,
    newToday: todayStat?.newLearned ?? 0,
    reviewedToday: todayStat?.reviewed ?? 0,
    accuracy7d: total ? Math.round(((week._sum.correct ?? 0) / total) * 100) : null,
  };
}

/** Bộ từ nên học tiếp: bộ vừa học gần nhất còn từ mới → bộ đầu tiên của lộ trình đã ghim → bộ đầu tiên của lộ trình thông dụng. */
export async function getContinueDeck(userId: string) {
  const hasNew = async (deckId: string) =>
    (await db.word.count({
      where: {
        deckId,
        OR: [{ cardProgress: { none: { userId } } }, { cardProgress: { some: { userId, state: "NEW" } } }],
      },
    })) > 0;

  const recent = await db.reviewLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { word: { select: { deckId: true } } },
  });
  for (const id of [...new Set(recent.map((r) => r.word.deckId))]) {
    if (await hasNew(id))
      return db.deck.findUnique({ where: { id }, select: { id: true, title: true, emoji: true } });
  }

  const paths = await db.learningPath.findMany({
    orderBy: [{ order: "asc" }],
    include: {
      userPaths: { where: { userId }, select: { pinned: true } },
      stages: {
        orderBy: { order: "asc" },
        include: { decks: { orderBy: { order: "asc" }, select: { deckId: true } } },
      },
    },
  });
  const ordered = [
    ...paths.filter((p) => p.userPaths[0]?.pinned),
    ...paths.filter((p) => !p.userPaths[0]?.pinned),
  ];
  for (const p of ordered) {
    for (const s of p.stages)
      for (const d of s.decks)
        if (await hasNew(d.deckId))
          return db.deck.findUnique({
            where: { id: d.deckId },
            select: { id: true, title: true, emoji: true },
          });
  }
  return null;
}
