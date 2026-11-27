// Ghi nội dung hệ thống (bộ từ, lộ trình) vào DB. Idempotent: chạy lại nhiều lần không tạo trùng.
// Tối ưu số truy vấn (seed chạy trong bước build trên Vercel, DB có thể ở xa):
// chỉ ghi các từ mới/thay đổi, lần chạy lại khi nội dung không đổi chỉ tốn ~2 truy vấn mỗi bộ.
// Dùng chung cho prisma/seed.ts và scripts/import-deck.ts. Không import "server-only" để chạy được bằng tsx.
import type { PrismaClient } from "@/generated/prisma/client";
import type { DeckFile, PathFile } from "@/lib/content/schema";
import { wordSearchText } from "@/lib/text";

export type SyncStats = { created: number; updated: number; deleted: number };

/** Upsert bộ từ hệ thống theo slug; từ theo (deckId, term); xoá từ không còn trong file. */
export async function upsertSystemDeck(db: PrismaClient, deck: DeckFile): Promise<SyncStats> {
  const data = {
    title: deck.title,
    description: deck.description,
    category: deck.category,
    level: deck.level,
    topic: deck.topic,
    emoji: deck.emoji,
    ownerId: null,
    isPublic: true,
  };
  const row = await db.deck.upsert({
    where: { slug: deck.slug },
    create: { slug: deck.slug, ...data },
    update: data,
  });

  const existing = await db.word.findMany({ where: { deckId: row.id } });
  const byTerm = new Map(existing.map((w) => [w.term, w]));
  const wanted = deck.words.map((w, order) => ({
    term: w.term,
    phonetic: w.phonetic,
    partOfSpeech: w.partOfSpeech,
    meaningVi: w.meaningVi,
    meaningEn: w.meaningEn ?? null,
    example: w.example,
    exampleVi: w.exampleVi,
    synonyms: w.synonyms,
    order,
    searchText: wordSearchText(w),
  }));

  const toCreate = wanted.filter((w) => !byTerm.has(w.term));
  const toUpdate = wanted.filter((w) => {
    const cur = byTerm.get(w.term);
    if (!cur) return false;
    return (
      cur.phonetic !== w.phonetic ||
      cur.partOfSpeech !== w.partOfSpeech ||
      cur.meaningVi !== w.meaningVi ||
      cur.meaningEn !== w.meaningEn ||
      cur.example !== w.example ||
      cur.exampleVi !== w.exampleVi ||
      cur.order !== w.order ||
      cur.searchText !== w.searchText ||
      cur.synonyms.join("|") !== w.synonyms.join("|")
    );
  });
  const wantedTerms = new Set(wanted.map((w) => w.term));
  const toDelete = existing.filter((w) => !wantedTerms.has(w.term)).map((w) => w.id);

  const ops = [];
  if (toDelete.length) ops.push(db.word.deleteMany({ where: { id: { in: toDelete } } }));
  if (toCreate.length)
    ops.push(db.word.createMany({ data: toCreate.map((w) => ({ ...w, deckId: row.id })) }));
  for (const w of toUpdate) ops.push(db.word.update({ where: { id: byTerm.get(w.term)!.id }, data: w }));
  if (ops.length) await db.$transaction(ops);

  return { created: toCreate.length, updated: toUpdate.length, deleted: toDelete.length };
}

/** Upsert lộ trình theo slug; các chặng theo (pathId, order); liên kết bộ từ được ghi lại khi thay đổi. */
export async function upsertPath(db: PrismaClient, path: PathFile) {
  const data = {
    title: path.title,
    exam: path.exam,
    group: path.group,
    difficulty: path.difficulty,
    description: path.description,
    levelFrom: path.levelFrom,
    levelTo: path.levelTo,
    emoji: path.emoji,
    order: path.order,
  };
  const row = await db.learningPath.upsert({
    where: { slug: path.slug },
    create: { slug: path.slug, ...data },
    update: data,
  });

  const [decks, stages] = await Promise.all([
    db.deck.findMany({
      where: { slug: { in: path.stages.flatMap((s) => s.decks) } },
      select: { id: true, slug: true },
    }),
    db.pathStage.findMany({
      where: { pathId: row.id },
      include: { decks: { orderBy: { order: "asc" }, select: { deckId: true } } },
    }),
  ]);
  const idBySlug = new Map(decks.map((d) => [d.slug!, d.id]));
  const stageByOrder = new Map(stages.map((s) => [s.order, s]));

  const ops = [];
  const extra = stages.filter((s) => s.order >= path.stages.length).map((s) => s.id);
  if (extra.length) ops.push(db.pathStage.deleteMany({ where: { id: { in: extra } } }));
  if (ops.length) await db.$transaction(ops);

  for (const [order, stage] of path.stages.entries()) {
    const deckIds = stage.decks.filter((slug) => idBySlug.has(slug)).map((slug) => idBySlug.get(slug)!);
    const cur = stageByOrder.get(order);
    const unchanged =
      cur &&
      cur.title === stage.title &&
      cur.targetLevel === stage.targetLevel &&
      cur.decks.map((d) => d.deckId).join(",") === deckIds.join(",");
    if (unchanged) continue;

    const s = await db.pathStage.upsert({
      where: { pathId_order: { pathId: row.id, order } },
      create: { pathId: row.id, order, title: stage.title, targetLevel: stage.targetLevel },
      update: { title: stage.title, targetLevel: stage.targetLevel },
    });
    await db.$transaction([
      db.pathStageDeck.deleteMany({ where: { stageId: s.id } }),
      db.pathStageDeck.createMany({
        data: deckIds.map((deckId, i) => ({ stageId: s.id, deckId, order: i })),
      }),
    ]);
  }
  return row;
}
