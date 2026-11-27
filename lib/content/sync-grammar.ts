// Ghi chủ đề ngữ pháp + bài tập vào DB. Idempotent: upsert chủ đề theo slug, bài tập theo (topicId, key);
// chỉ ghi bài tập mới/thay đổi, xoá bài tập không còn trong file. Không import "server-only" để chạy bằng tsx.
import type { PrismaClient } from "@/generated/prisma/client";
import type { GrammarTopicFile } from "@/lib/content/grammar";
import type { SyncStats } from "@/lib/content/sync";
import { toDbColumns } from "@/lib/grammar/types";

export async function upsertGrammarTopic(db: PrismaClient, t: GrammarTopicFile): Promise<SyncStats> {
  const data = {
    title: t.title,
    titleEn: t.titleEn,
    level: t.level,
    stage: t.stage,
    goals: t.goals,
    category: t.category,
    order: t.order,
    summary: t.summary,
    contentMd: t.contentMd,
  };
  const topic = await db.grammarTopic.upsert({
    where: { slug: t.slug },
    create: { slug: t.slug, ...data },
    update: data,
  });

  const existing = await db.grammarExercise.findMany({ where: { topicId: topic.id } });
  const byKey = new Map(existing.map((e) => [e.key, e]));
  const wanted = t.exercises.map((e) => {
    const { options, answer } = toDbColumns(e);
    return {
      key: e.key,
      type: e.type,
      prompt: e.prompt,
      options: options ?? undefined,
      answer: answer as object,
      explanation: e.explanation,
      difficulty: e.difficulty,
    };
  });

  // jsonb của Postgres tự sắp lại thứ tự khoá → so sánh sau khi sắp khoá
  const stable = (v: unknown): string =>
    Array.isArray(v)
      ? `[${v.map(stable).join(",")}]`
      : v && typeof v === "object"
        ? `{${Object.keys(v)
            .sort()
            .map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`)
            .join(",")}}`
        : JSON.stringify(v ?? null);
  const same = (a: unknown, b: unknown) => stable(a) === stable(b);
  const toCreate = wanted.filter((w) => !byKey.has(w.key));
  const toUpdate = wanted.filter((w) => {
    const cur = byKey.get(w.key);
    return (
      cur &&
      (cur.type !== w.type ||
        cur.prompt !== w.prompt ||
        cur.explanation !== w.explanation ||
        cur.difficulty !== w.difficulty ||
        !same(cur.options, w.options) ||
        !same(cur.answer, w.answer))
    );
  });
  const keys = new Set(wanted.map((w) => w.key));
  const toDelete = existing.filter((e) => !keys.has(e.key)).map((e) => e.id);

  if (toCreate.length)
    await db.grammarExercise.createMany({ data: toCreate.map((w) => ({ ...w, topicId: topic.id })) });
  for (const w of toUpdate)
    await db.grammarExercise.update({ where: { topicId_key: { topicId: topic.id, key: w.key } }, data: w });
  if (toDelete.length) await db.grammarExercise.deleteMany({ where: { id: { in: toDelete } } });

  return { created: toCreate.length, updated: toUpdate.length, deleted: toDelete.length };
}
