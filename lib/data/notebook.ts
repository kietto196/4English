import "server-only";
import { db } from "@/lib/db";
import type { WordRow } from "@/components/deck/word-list";
import { memoryLevel } from "@/lib/srs/level";

export const HARD_LAPSES = 3;
/** Từ có ít nhất 4 lượt trả lời và sai từ 50% trở lên cũng là "từ khó". */
export const HARD_MIN_ATTEMPTS = 4;

/** Id các từ khó của người dùng: lapses ≥ 3 hoặc tỉ lệ sai cao. */
export async function getHardWordIds(userId: string): Promise<string[]> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT cp."wordId" AS id FROM "CardProgress" cp
    WHERE cp."userId" = ${userId} AND cp.lapses >= ${HARD_LAPSES}
    UNION
    SELECT rl."wordId" AS id FROM "ReviewLog" rl
    WHERE rl."userId" = ${userId}
    GROUP BY rl."wordId"
    HAVING COUNT(*) >= ${HARD_MIN_ATTEMPTS}
       AND SUM(CASE WHEN rl.correct THEN 0 ELSE 1 END) * 2 >= COUNT(*)`;
  return rows.map((r) => r.id);
}

export type NotebookTab = "starred" | "hard";

export async function getNotebook(userId: string, tab: NotebookTab) {
  const hardIds = tab === "hard" ? await getHardWordIds(userId) : [];
  const words = await db.word.findMany({
    where: {
      deck: { OR: [{ ownerId: null }, { ownerId: userId }] },
      ...(tab === "starred"
        ? { cardProgress: { some: { userId, starred: true } } }
        : { id: { in: hardIds } }),
    },
    include: {
      cardProgress: {
        where: { userId },
        select: { state: true, intervalDays: true, starred: true, suspended: true },
      },
    },
    orderBy: [{ term: "asc" }],
    take: 500,
  });

  // cùng một từ có thể nằm ở nhiều bộ: chỉ giữ một bản (ưu tiên bản có tiến độ)
  const byTerm = new Map<string, (typeof words)[number]>();
  for (const w of words) {
    const k = w.term.toLowerCase();
    const cur = byTerm.get(k);
    if (!cur || (!cur.cardProgress[0] && w.cardProgress[0])) byTerm.set(k, w);
  }

  const rows: WordRow[] = [...byTerm.values()].map((w) => {
    const cp = w.cardProgress[0];
    return {
      id: w.id,
      term: w.term,
      phonetic: w.phonetic,
      partOfSpeech: w.partOfSpeech,
      meaningVi: w.meaningVi,
      meaningEn: w.meaningEn,
      example: w.example,
      exampleVi: w.exampleVi,
      synonyms: w.synonyms,
      audioUrl: w.audioUrl,
      level: memoryLevel(cp),
      starred: cp?.starred ?? false,
      suspended: cp?.suspended ?? false,
    };
  });
  return rows;
}

export async function countNotebook(userId: string) {
  const [starred, hardIds] = await Promise.all([
    db.cardProgress.count({ where: { userId, starred: true } }),
    getHardWordIds(userId),
  ]);
  return { starred, hard: hardIds.length };
}
