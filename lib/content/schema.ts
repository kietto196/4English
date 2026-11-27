import { z } from "zod";
import { findTerm } from "@/lib/content/term-match";

export const DECK_CATEGORIES = [
  "TOEIC",
  "IELTS_ACADEMIC",
  "IELTS_GENERAL",
  "THPT",
  "COMMON_3000",
  "GENERAL",
  "PROFESSIONAL",
  "SCHOOL",
  "TOPIC",
  "CUSTOM",
] as const;
export type DeckCategory = (typeof DECK_CATEGORIES)[number];

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "phrase",
  "phrasal verb",
  "preposition",
  "conjunction",
  "pronoun",
  "determiner",
  "interjection",
] as const;

const nonEmpty = z.string().trim().min(1);

export const wordSchema = z
  .object({
    term: nonEmpty.max(60),
    phonetic: z
      .string()
      .trim()
      .regex(/^\/[^/]+\/$/, "IPA phải đặt trong dấu /…/"),
    partOfSpeech: z.enum(PARTS_OF_SPEECH),
    meaningVi: nonEmpty.max(120),
    meaningEn: nonEmpty.max(200).optional(),
    example: nonEmpty.max(220),
    exampleVi: nonEmpty.max(260),
    synonyms: z.array(nonEmpty).max(6).default([]),
  })
  .superRefine((w, ctx) => {
    if (!findTerm(w.term, w.example)) {
      ctx.addIssue({
        code: "custom",
        path: ["example"],
        message: `câu ví dụ không chứa "${w.term}" (hoặc biến thể s/es/ed/ing)`,
      });
    }
  });

export const deckFileSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug chỉ gồm a-z, 0-9 và dấu -"),
    title: nonEmpty.max(80),
    description: nonEmpty.max(240),
    category: z.enum(DECK_CATEGORIES),
    level: nonEmpty.max(40),
    topic: nonEmpty.max(40),
    emoji: nonEmpty.max(8),
    words: z.array(wordSchema).min(1),
  })
  .superRefine((d, ctx) => {
    const seen = new Map<string, number>();
    d.words.forEach((w, i) => {
      const key = w.term.toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["words", i, "term"],
          message: `từ "${w.term}" bị trùng với dòng ${seen.get(key)! + 1}`,
        });
      } else seen.set(key, i);
    });
  });

export const PATH_GROUPS = ["LEVEL", "THPT", "IELTS", "TOEIC", "WORK", "SCHOOL"] as const;
export type PathGroup = (typeof PATH_GROUPS)[number];

export const pathFileSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: nonEmpty,
  exam: nonEmpty,
  group: z.enum(PATH_GROUPS),
  difficulty: z.number().int().min(1).max(5),
  description: nonEmpty,
  levelFrom: nonEmpty,
  levelTo: nonEmpty,
  emoji: nonEmpty.max(8),
  order: z.number().int(),
  stages: z
    .array(
      z.object({
        title: nonEmpty,
        targetLevel: nonEmpty,
        decks: z.array(z.string()).min(1),
      }),
    )
    .min(1),
});

export type WordInput = z.infer<typeof wordSchema>;
export type DeckFile = z.infer<typeof deckFileSchema>;
export type PathFile = z.infer<typeof pathFileSchema>;
