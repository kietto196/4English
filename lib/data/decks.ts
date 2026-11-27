import "server-only";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { MASTERED_INTERVAL_DAYS } from "@/lib/srs/level";
import { normalizeSearch } from "@/lib/text";

export type DeckProgress = { total: number; learned: number; mastered: number };

/** Tiến độ của user trên nhiều bộ từ trong 1 truy vấn. */
export async function getDeckProgress(userId: string, deckIds: string[]): Promise<Map<string, DeckProgress>> {
  const map = new Map<string, DeckProgress>();
  if (deckIds.length === 0) return map;
  const rows = await db.$queryRaw<{ deckId: string; total: number; learned: number; mastered: number }[]>`
    SELECT w."deckId",
           COUNT(*)::int AS total,
           COUNT(cp.id) FILTER (WHERE cp.state <> 'NEW')::int AS learned,
           COUNT(cp.id) FILTER (WHERE cp.state = 'REVIEW' AND cp."intervalDays" >= ${MASTERED_INTERVAL_DAYS})::int AS mastered
    FROM "Word" w
    LEFT JOIN "CardProgress" cp ON cp."wordId" = w.id AND cp."userId" = ${userId}
    WHERE w."deckId" IN (${Prisma.join(deckIds)})
    GROUP BY w."deckId"`;
  for (const r of rows) map.set(r.deckId, { total: r.total, learned: r.learned, mastered: r.mastered });
  return map;
}

export function percent(p: DeckProgress | undefined, key: "learned" | "mastered" = "mastered"): number {
  if (!p || p.total === 0) return 0;
  return Math.round((p[key] / p.total) * 100);
}

export type LibraryFilters = { category?: string; level?: string; topic?: string; q?: string };

const CATEGORY_ORDER = [
  "COMMON_3000",
  "GENERAL",
  "THPT",
  "IELTS_ACADEMIC",
  "IELTS_GENERAL",
  "TOEIC",
  "PROFESSIONAL",
  "SCHOOL",
  "TOPIC",
];

/** Bộ từ hệ thống cho trang Thư viện (lọc + tìm theo tên). */
export async function listSystemDecks(filters: LibraryFilters) {
  const q = filters.q?.trim();
  const decks = await db.deck.findMany({
    where: {
      ownerId: null,
      ...(filters.category && { category: filters.category }),
      ...(filters.level && { level: filters.level }),
      ...(filters.topic && { topic: filters.topic }),
      ...(q && {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { topic: { contains: q, mode: "insensitive" } },
        ],
      }),
    },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      level: true,
      topic: true,
      emoji: true,
      _count: { select: { words: true } },
    },
  });
  return decks.sort(
    (a, b) =>
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
      (a.level ?? "").localeCompare(b.level ?? "", "vi", { numeric: true }) ||
      a.title.localeCompare(b.title, "vi"),
  );
}

/** Các giá trị có sẵn cho bộ lọc Thư viện. */
export async function getLibraryFacets() {
  const rows = await db.deck.findMany({
    where: { ownerId: null },
    select: { category: true, level: true, topic: true },
  });
  const uniq = (xs: (string | null)[]) =>
    [...new Set(xs.filter((x): x is string => Boolean(x)))].sort((a, b) =>
      a.localeCompare(b, "vi", { numeric: true }),
    );
  return {
    categories: CATEGORY_ORDER.filter((c) => rows.some((r) => r.category === c)),
    levels: uniq(rows.map((r) => r.level)),
    topics: uniq(rows.map((r) => r.topic)),
  };
}

/** Bộ từ mà user được xem: bộ hệ thống hoặc bộ của chính user. */
export async function getDeckForUser(deckId: string, userId: string) {
  return db.deck.findFirst({
    where: { id: deckId, OR: [{ ownerId: null }, { ownerId: userId }] },
    include: {
      words: {
        orderBy: { order: "asc" },
        include: {
          cardProgress: {
            where: { userId },
            select: { state: true, intervalDays: true, starred: true, suspended: true, lapses: true },
          },
        },
      },
      userDecks: { where: { userId }, select: { pinned: true } },
    },
  });
}

/** Bộ từ của tôi: bộ tự tạo + bộ hệ thống đã thêm vào thư viện. */
export async function listMyDecks(userId: string) {
  const select = {
    id: true,
    title: true,
    description: true,
    category: true,
    level: true,
    emoji: true,
    ownerId: true,
    _count: { select: { words: true } },
  } as const;
  const [owned, added] = await Promise.all([
    db.deck.findMany({ where: { ownerId: userId }, select, orderBy: { updatedAt: "desc" } }),
    db.deck.findMany({
      where: { ownerId: null, userDecks: { some: { userId } } },
      select,
      orderBy: { title: "asc" },
    }),
  ]);
  return { owned, added };
}

/** Lộ trình kèm các chặng và bộ từ. */
export async function listPaths(userId: string) {
  return db.learningPath.findMany({
    orderBy: { order: "asc" },
    include: {
      stages: { orderBy: { order: "asc" }, include: { decks: { select: { deckId: true } } } },
      userPaths: { where: { userId }, select: { pinned: true } },
    },
  });
}

export async function getPath(slug: string, userId: string) {
  return db.learningPath.findUnique({
    where: { slug },
    include: {
      stages: {
        orderBy: { order: "asc" },
        include: {
          decks: {
            orderBy: { order: "asc" },
            include: {
              deck: {
                select: {
                  id: true,
                  title: true,
                  emoji: true,
                  level: true,
                  description: true,
                  _count: { select: { words: true } },
                },
              },
            },
          },
        },
      },
      userPaths: { where: { userId }, select: { pinned: true } },
    },
  });
}

/** Tìm từ trong thư viện (bộ hệ thống + bộ của user), không phân biệt dấu ở phần nghĩa. */
export async function searchWords(userId: string, query: string, limit = 50) {
  const q = normalizeSearch(query);
  if (q.length === 0) return [];
  const words = await db.word.findMany({
    where: {
      searchText: { contains: q },
      deck: { OR: [{ ownerId: null }, { ownerId: userId }] },
    },
    include: { deck: { select: { id: true, title: true, emoji: true, ownerId: true } } },
    take: 300,
  });

  // Gộp các từ trùng nhau ở nhiều bộ; ưu tiên khớp term chính xác → bắt đầu bằng → chứa.
  const groups = new Map<string, { word: (typeof words)[number]; decks: (typeof words)[number]["deck"][] }>();
  for (const w of words) {
    const key = `${w.term.toLowerCase()}|${w.partOfSpeech ?? ""}`;
    const g = groups.get(key);
    if (g) g.decks.push(w.deck);
    else groups.set(key, { word: w, decks: [w.deck] });
  }
  const rank = (term: string) => {
    const t = normalizeSearch(term);
    return t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : 3;
  };
  return [...groups.values()]
    .sort((a, b) => rank(a.word.term) - rank(b.word.term) || a.word.term.localeCompare(b.word.term))
    .slice(0, limit);
}
