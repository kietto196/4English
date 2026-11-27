"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { wordSearchText } from "@/lib/text";
import { vi } from "@/lib/i18n/vi";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const id = z.string().min(1).max(64);

async function visibleDeck(deckId: string, userId: string) {
  return db.deck.findFirst({ where: { id: deckId, OR: [{ ownerId: null }, { ownerId: userId }] } });
}

/** Thêm/bỏ bộ từ hệ thống khỏi "Thư viện của tôi". */
export async function toggleLibraryDeck(deckId: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = id.safeParse(deckId);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };
  const deck = await visibleDeck(parsed.data, user.id);
  if (!deck) return { ok: false, error: vi.common.notFound };

  const key = { userId_deckId: { userId: user.id, deckId: deck.id } };
  const existing = await db.userDeck.findUnique({ where: key });
  if (existing) await db.userDeck.delete({ where: key });
  else await db.userDeck.create({ data: { userId: user.id, deckId: deck.id } });

  revalidatePath(`/decks/${deck.id}`);
  revalidatePath("/decks/mine");
  return { ok: true, message: existing ? vi.deck.removedFromLibrary : vi.deck.addedToLibrary };
}

/** Sao chép bộ từ thành bộ của tôi (để chỉnh sửa) rồi chuyển tới bộ mới. */
export async function copyDeckToMine(deckId: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = id.safeParse(deckId);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };
  const deck = await db.deck.findFirst({
    where: { id: parsed.data, OR: [{ ownerId: null }, { ownerId: user.id }] },
    include: { words: { orderBy: { order: "asc" } } },
  });
  if (!deck) return { ok: false, error: vi.common.notFound };

  const copy = await db.deck.create({
    data: {
      ownerId: user.id,
      title: vi.deck.copyTitle(deck.title),
      description: deck.description,
      category: "CUSTOM",
      level: deck.level,
      topic: deck.topic,
      emoji: deck.emoji,
      isPublic: false,
      words: {
        create: deck.words.map((w) => ({
          term: w.term,
          phonetic: w.phonetic,
          partOfSpeech: w.partOfSpeech,
          meaningVi: w.meaningVi,
          meaningEn: w.meaningEn,
          example: w.example,
          exampleVi: w.exampleVi,
          synonyms: w.synonyms,
          imageUrl: w.imageUrl,
          audioUrl: w.audioUrl,
          order: w.order,
          searchText: w.searchText,
        })),
      },
    },
  });
  revalidatePath("/decks/mine");
  redirect(`/decks/${copy.id}`);
}

const wordAction = z.object({ wordId: id, action: z.enum(["star", "suspend", "reset"]) });

/** Thao tác trên một từ: đánh dấu sao, tạm ẩn, đặt lại tiến độ. */
export async function updateWordProgress(input: {
  wordId: string;
  action: "star" | "suspend" | "reset";
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = wordAction.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };
  const { wordId, action } = parsed.data;

  const word = await db.word.findFirst({
    where: { id: wordId, deck: { OR: [{ ownerId: null }, { ownerId: user.id }] } },
    select: { id: true, deckId: true },
  });
  if (!word) return { ok: false, error: vi.common.notFound };

  const key = { userId_wordId: { userId: user.id, wordId: word.id } };
  const current = await db.cardProgress.findUnique({ where: key });
  let message: string;

  if (action === "star") {
    const starred = !current?.starred;
    await db.cardProgress.upsert({
      where: key,
      create: { userId: user.id, wordId: word.id, starred },
      update: { starred },
    });
    message = starred ? vi.deck.starred : vi.deck.unstarred;
  } else if (action === "suspend") {
    const suspended = !current?.suspended;
    await db.cardProgress.upsert({
      where: key,
      create: { userId: user.id, wordId: word.id, suspended },
      update: { suspended },
    });
    message = suspended ? vi.deck.suspended : vi.deck.unsuspended;
  } else {
    if (current) {
      await db.cardProgress.update({
        where: key,
        data: {
          state: "NEW",
          step: 0,
          ease: 2.5,
          intervalDays: 0,
          dueAt: new Date(),
          reps: 0,
          lapses: 0,
          lastReviewedAt: null,
        },
      });
    }
    message = vi.deck.reset;
  }

  revalidatePath(`/decks/${word.deckId}`);
  revalidatePath("/notebook");
  return { ok: true, message };
}

/** Ghim/bỏ ghim lộ trình. */
export async function togglePinPath(pathId: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = id.safeParse(pathId);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };
  const path = await db.learningPath.findUnique({ where: { id: parsed.data } });
  if (!path) return { ok: false, error: vi.common.notFound };

  const key = { userId_pathId: { userId: user.id, pathId: path.id } };
  const existing = await db.userPath.findUnique({ where: key });
  const pinned = !existing?.pinned;
  await db.userPath.upsert({
    where: key,
    create: { userId: user.id, pathId: path.id, pinned },
    update: { pinned },
  });
  revalidatePath("/paths");
  revalidatePath(`/paths/${path.slug}`);
  return { ok: true, message: pinned ? vi.paths.pinned : vi.paths.unpinned };
}

/** Lưu một từ vào bộ của tôi. Không chỉ định bộ → dùng (hoặc tạo) bộ "Từ đã lưu". */
export async function saveWordToMyDeck(input: { wordId: string; deckId?: string }): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = z.object({ wordId: id, deckId: id.optional() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.common.invalidInput };

  const word = await db.word.findFirst({
    where: { id: parsed.data.wordId, deck: { OR: [{ ownerId: null }, { ownerId: user.id }] } },
  });
  if (!word) return { ok: false, error: vi.common.notFound };

  let target = parsed.data.deckId
    ? await db.deck.findFirst({ where: { id: parsed.data.deckId, ownerId: user.id } })
    : await db.deck.findFirst({ where: { ownerId: user.id, title: vi.search.savedDeckTitle } });
  if (parsed.data.deckId && !target) return { ok: false, error: vi.common.notFound };
  if (!target) {
    target = await db.deck.create({
      data: {
        ownerId: user.id,
        title: vi.search.savedDeckTitle,
        description: vi.search.savedDeckDescription,
        category: "CUSTOM",
        emoji: "⭐",
        isPublic: false,
      },
    });
  }

  const exists = await db.word.findFirst({
    where: { deckId: target.id, term: { equals: word.term, mode: "insensitive" } },
  });
  if (exists) return { ok: true, message: vi.search.alreadyInDeck(target.title) };

  const count = await db.word.count({ where: { deckId: target.id } });
  await db.word.create({
    data: {
      deckId: target.id,
      term: word.term,
      phonetic: word.phonetic,
      partOfSpeech: word.partOfSpeech,
      meaningVi: word.meaningVi,
      meaningEn: word.meaningEn,
      example: word.example,
      exampleVi: word.exampleVi,
      synonyms: word.synonyms,
      audioUrl: word.audioUrl,
      order: count,
      searchText: word.searchText || wordSearchText(word),
    },
  });
  await db.deck.update({ where: { id: target.id }, data: { updatedAt: new Date() } });
  revalidatePath("/decks/mine");
  revalidatePath(`/decks/${target.id}`);
  return { ok: true, message: vi.search.savedTo(target.title) };
}
