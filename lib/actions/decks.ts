"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth/session";
import { normalizePhonetic } from "@/lib/dictionary";
import { wordSearchText } from "@/lib/text";
import { deckInputSchema, type DeckData, type DeckInput } from "@/lib/validation/deck";
import { vi } from "@/lib/i18n/vi";

export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

const MAX_DECKS_PER_USER = 100;

function firstError(issues: { path: PropertyKey[]; message: string }[]): string {
  const i = issues[0];
  const [scope, idx] = i.path;
  if (scope === "words" && typeof idx === "number") return `Dòng ${idx + 1}: ${i.message}`;
  return i.message;
}

function wordData(w: DeckData["words"][number], order: number) {
  const phonetic = normalizePhonetic(w.phonetic) ?? null;
  return {
    term: w.term,
    phonetic,
    partOfSpeech: w.partOfSpeech,
    meaningVi: w.meaningVi,
    meaningEn: w.meaningEn,
    example: w.example,
    exampleVi: w.exampleVi,
    audioUrl: w.audioUrl,
    order,
    searchText: wordSearchText(w),
  };
}

/** Tạo bộ từ mới của người dùng rồi chuyển tới trang bộ từ. */
export async function createDeck(input: DeckInput): Promise<SaveResult> {
  const user = await requireUser();
  const parsed = deckInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error.issues) };
  const d = parsed.data;

  const count = await db.deck.count({ where: { ownerId: user.id } });
  if (count >= MAX_DECKS_PER_USER) return { ok: false, error: vi.editor.tooManyDecks(MAX_DECKS_PER_USER) };

  const deck = await db.deck.create({
    data: {
      ownerId: user.id,
      title: d.title,
      description: d.description,
      category: "CUSTOM",
      emoji: d.emoji,
      isPublic: false,
      words: { create: d.words.map((w, i) => wordData(w, i)) },
    },
  });
  revalidatePath("/decks/mine");
  redirect(`/decks/${deck.id}`);
}

/** Cập nhật bộ từ của chính người dùng. Giữ nguyên tiến độ học của các từ cũ (theo id). */
export async function updateDeck(deckId: string, input: DeckInput): Promise<SaveResult> {
  const user = await requireUser();
  const parsed = deckInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error.issues) };
  const d = parsed.data;

  const deck = await db.deck.findFirst({
    where: { id: deckId, ownerId: user.id },
    select: { id: true, words: { select: { id: true } } },
  });
  if (!deck) return { ok: false, error: vi.common.notFound };

  const existing = new Set(deck.words.map((w) => w.id));
  const keep = new Set(d.words.map((w) => w.id).filter((id): id is string => !!id && existing.has(id)));

  try {
    await db.$transaction([
      db.deck.update({
        where: { id: deck.id },
        data: { title: d.title, description: d.description, emoji: d.emoji },
      }),
      db.word.deleteMany({ where: { deckId: deck.id, id: { notIn: [...keep] } } }),
      ...d.words.map((w, i) =>
        w.id && keep.has(w.id)
          ? db.word.update({ where: { id: w.id }, data: wordData(w, i) })
          : db.word.create({ data: { deckId: deck.id, ...wordData(w, i) } }),
      ),
    ]);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: vi.editor.conflict };
    }
    console.error("updateDeck", err);
    return { ok: false, error: vi.common.genericError };
  }

  revalidatePath(`/decks/${deck.id}`);
  revalidatePath("/decks/mine");
  revalidatePath("/notebook");
  return { ok: true, id: deck.id };
}

/** Xoá bộ từ của chính người dùng (kèm từ và tiến độ học của các từ đó). */
export async function deleteDeck(deckId: string): Promise<{ ok: false; error: string }> {
  const user = await requireUser();
  const deck = await db.deck.findFirst({ where: { id: deckId, ownerId: user.id }, select: { id: true } });
  if (!deck) return { ok: false, error: vi.common.notFound };
  await db.deck.delete({ where: { id: deck.id } });
  revalidatePath("/decks/mine");
  revalidatePath("/notebook");
  redirect("/decks/mine");
}
