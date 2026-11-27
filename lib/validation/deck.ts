import { z } from "zod";

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const userWordSchema = z.object({
  id: z.string().max(64).optional(),
  term: z.string().trim().min(1, "thiếu từ tiếng Anh").max(60, "từ tiếng Anh dài quá 60 ký tự"),
  meaningVi: z.string().trim().min(1, "thiếu nghĩa tiếng Việt").max(120, "nghĩa dài quá 120 ký tự"),
  phonetic: opt(80),
  partOfSpeech: opt(20),
  meaningEn: opt(200),
  example: opt(300),
  exampleVi: opt(300),
  audioUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v && /^https?:\/\//.test(v) ? v : null)),
});

export const MAX_WORDS_PER_DECK = 500;

export const deckInputSchema = z
  .object({
    title: z.string().trim().min(1, "Hãy nhập tên bộ từ.").max(80, "Tên bộ từ tối đa 80 ký tự."),
    description: opt(240),
    emoji: z
      .string()
      .trim()
      .max(8)
      .optional()
      .transform((v) => v || "📘"),
    words: z
      .array(userWordSchema)
      .min(1, "Thêm ít nhất 1 từ có đủ từ tiếng Anh và nghĩa.")
      .max(MAX_WORDS_PER_DECK, `Mỗi bộ tối đa ${MAX_WORDS_PER_DECK} từ.`),
  })
  .superRefine((d, ctx) => {
    const seen = new Map<string, number>();
    d.words.forEach((w, i) => {
      const k = w.term.toLowerCase();
      if (seen.has(k)) {
        ctx.addIssue({
          code: "custom",
          path: ["words", i, "term"],
          message: `trùng với từ ở dòng ${seen.get(k)! + 1}`,
        });
      } else seen.set(k, i);
    });
  });

export type DeckInput = z.input<typeof deckInputSchema>;
export type DeckData = z.output<typeof deckInputSchema>;
