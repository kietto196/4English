import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { dayKey } from "@/lib/date";
import { getHardWordIds } from "@/lib/data/notebook";
import { MASTERED_INTERVAL_DAYS } from "@/lib/srs/level";
import { shuffle } from "@/lib/practice/answer";
import type { CardState } from "@/lib/srs";
import {
  PRACTICE_MODES,
  STUDY_COUNTS,
  STUDY_FILTERS,
  STUDY_ORDERS,
  type PoolWord,
  type SessionWord,
} from "@/lib/practice/types";

export const studyParamsSchema = z.object({
  deck: z.string().max(64).default("all"),
  filter: z.enum(STUDY_FILTERS).catch("all"),
  order: z.enum(STUDY_ORDERS).catch("random"),
  count: z.coerce
    .number()
    .refine((n) => (STUDY_COUNTS as readonly number[]).includes(n))
    .catch(20),
  mode: z.enum(PRACTICE_MODES).catch("mixed"),
});
export type StudyParams = z.infer<typeof studyParamsSchema>;

export function parseStudyParams(sp: Record<string, string | string[] | undefined>, deckOverride?: string) {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return studyParamsSchema.parse({
    deck: deckOverride ?? one(sp.deck) ?? "all",
    filter: one(sp.filter),
    order: one(sp.order),
    count: one(sp.count),
    mode: one(sp.mode),
  });
}

const visibleDeck = (userId: string): Prisma.DeckWhereInput => ({
  OR: [{ ownerId: null }, { ownerId: userId }],
});

/** Điều kiện lọc từ theo bộ + trạng thái học của user. Luôn bỏ thẻ đang tạm ẩn. */
export function wordWhere(
  userId: string,
  deck: string,
  filter: StudyParams["filter"],
  now = new Date(),
  hardIds: string[] = [],
) {
  const deckWhere: Prisma.WordWhereInput =
    deck === "all" ? { deck: visibleDeck(userId) } : { deckId: deck, deck: visibleDeck(userId) };
  const notSuspended: Prisma.WordWhereInput = { cardProgress: { none: { userId, suspended: true } } };
  const some = (w: Prisma.CardProgressWhereInput): Prisma.WordWhereInput => ({
    cardProgress: { some: { userId, ...w } },
  });

  let f: Prisma.WordWhereInput = {};
  switch (filter) {
    case "new":
      f = { OR: [{ cardProgress: { none: { userId } } }, some({ state: "NEW" })] };
      break;
    case "learning":
      f = some({
        state: { not: "NEW" },
        OR: [{ state: { in: ["LEARNING", "RELEARNING"] } }, { intervalDays: { lt: MASTERED_INTERVAL_DAYS } }],
      });
      break;
    case "due":
      f = some({ state: { not: "NEW" }, dueAt: { lte: now } });
      break;
    case "hard":
      f = { id: { in: hardIds } };
      break;
    case "starred":
      f = some({ starred: true });
      break;
    case "mastered":
      f = some({ state: "REVIEW", intervalDays: { gte: MASTERED_INTERVAL_DAYS } });
      break;
  }
  return { AND: [deckWhere, notSuspended, f] } satisfies Prisma.WordWhereInput;
}

export async function countReady(userId: string, p: Pick<StudyParams, "deck" | "filter">) {
  const hardIds = p.filter === "hard" ? await getHardWordIds(userId) : [];
  return db.word.count({ where: wordWhere(userId, p.deck, p.filter, new Date(), hardIds) });
}

const wordSelect = (userId: string) =>
  ({
    id: true,
    term: true,
    phonetic: true,
    partOfSpeech: true,
    meaningVi: true,
    meaningEn: true,
    example: true,
    exampleVi: true,
    audioUrl: true,
    deckId: true,
    cardProgress: {
      where: { userId },
      select: {
        state: true,
        step: true,
        ease: true,
        intervalDays: true,
        dueAt: true,
        reps: true,
        lapses: true,
      },
    },
  }) satisfies Prisma.WordSelect;

type WordRow = Prisma.WordGetPayload<{ select: ReturnType<typeof wordSelect> }>;

function toSessionWord(w: WordRow): SessionWord {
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
    audioUrl: w.audioUrl,
    card: cp
      ? {
          state: cp.state as CardState,
          step: cp.step,
          ease: cp.ease,
          intervalDays: cp.intervalDays,
          dueAt: cp.dueAt.toISOString(),
          reps: cp.reps,
          lapses: cp.lapses,
        }
      : null,
  };
}

/** Từ cho một phiên luyện tập theo bộ lọc. */
export async function getPracticeWords(userId: string, p: StudyParams): Promise<SessionWord[]> {
  const hardIds = p.filter === "hard" ? await getHardWordIds(userId) : [];
  const where = wordWhere(userId, p.deck, p.filter, new Date(), hardIds);
  let rows: WordRow[];
  if (p.order === "random") {
    const ids = await db.word.findMany({ where, select: { id: true } });
    const pick = shuffle(ids.map((r) => r.id)).slice(0, p.count);
    rows = await db.word.findMany({ where: { id: { in: pick } }, select: wordSelect(userId) });
    const pos = new Map(pick.map((id, i) => [id, i]));
    rows.sort((a, b) => pos.get(a.id)! - pos.get(b.id)!);
  } else {
    rows = await db.word.findMany({
      where,
      select: wordSelect(userId),
      orderBy: [{ deckId: "asc" }, { order: "asc" }],
      take: p.order === "due" ? 500 : p.count,
    });
    if (p.order === "due") {
      const due = (w: WordRow) => w.cardProgress[0]?.dueAt.getTime() ?? Number.MAX_SAFE_INTEGER;
      rows = rows.sort((a, b) => due(a) - due(b)).slice(0, p.count);
    }
  }
  return rows.map(toSessionWord);
}

/** Đáp án nhiễu: từ cùng các bộ với từ trong phiên (thêm từ ngẫu nhiên nếu quá ít). */
export async function getDistractorPool(userId: string, words: { id: string }[]): Promise<PoolWord[]> {
  const deckIds = await db.word.findMany({
    where: { id: { in: words.map((w) => w.id) } },
    select: { deckId: true },
    distinct: ["deckId"],
  });
  const select = { id: true, term: true, meaningVi: true, partOfSpeech: true } as const;
  const same = await db.word.findMany({
    where: { deckId: { in: deckIds.map((d) => d.deckId) } },
    select,
    take: 400,
  });
  if (same.length >= 40) return shuffle(same).slice(0, 160);
  const extra = await db.word.findMany({ where: { deck: { ownerId: null } }, select, take: 120 });
  return [...same, ...shuffle(extra)];
}

export async function getTodayStat(userId: string, timezone: string) {
  const date = dayKey(new Date(), timezone);
  const stat = await db.dailyStat.findUnique({ where: { userId_date: { userId, date } } });
  return { date, newLearned: stat?.newLearned ?? 0, reviewed: stat?.reviewed ?? 0 };
}

/** Lô từ mới cho phiên Học từ mới: N từ NEW đầu tiên của bộ. */
export async function getLearnBatch(userId: string, deckId: string, size: number) {
  const deck = await db.deck.findFirst({ where: { id: deckId, ...visibleDeck(userId) } });
  if (!deck) return null;
  const where = wordWhere(userId, deckId, "new");
  const [rows, remaining] = await Promise.all([
    db.word.findMany({ where, select: wordSelect(userId), orderBy: { order: "asc" }, take: size }),
    db.word.count({ where }),
  ]);
  return { deck, words: rows.map(toSessionWord), remaining };
}

/** Hàng đợi ôn tập: thẻ đến hạn, sắp theo dueAt, giới hạn theo lượt ôn còn lại hôm nay. */
export async function getReviewQueue(userId: string, deck: string, limit: number) {
  const rows = await db.word.findMany({
    where: wordWhere(userId, deck, "due"),
    select: wordSelect(userId),
    take: 1000,
  });
  return rows
    .sort((a, b) => a.cardProgress[0].dueAt.getTime() - b.cardProgress[0].dueAt.getTime())
    .slice(0, limit)
    .map(toSessionWord);
}

/** Danh sách bộ từ cho ô chọn ở trang Luyện tập. */
export async function getPracticeDecks(userId: string) {
  const decks = await db.deck.findMany({
    where: visibleDeck(userId),
    select: { id: true, title: true, emoji: true, category: true, ownerId: true },
    orderBy: [{ category: "asc" }, { title: "asc" }],
  });
  return decks;
}
