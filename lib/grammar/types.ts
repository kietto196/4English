import { z } from "zod";

export const GRAMMAR_LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
export const GRAMMAR_GOALS = ["TOEIC", "IELTS", "SPEAKING"] as const;
export type GrammarGoal = (typeof GRAMMAR_GOALS)[number];
export const GRAMMAR_STAGES = [1, 2, 3, 4, 5, 6] as const;

export const EXERCISE_TYPES = [
  "MULTIPLE_CHOICE",
  "FILL_BLANK",
  "WORD_ORDER",
  "ERROR_CORRECTION",
  "TRANSFORM",
  "MATCH",
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

const text = z.string().trim().min(1);
const accepted = z.array(text).min(1);

// Phần dùng chung giữa file nội dung và dữ liệu gửi xuống client (không có "key").
export const exerciseBodySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("MULTIPLE_CHOICE"),
    prompt: text,
    options: z.array(text).min(2).max(4),
    answer: text,
  }),
  z.object({
    type: z.literal("FILL_BLANK"),
    prompt: text.refine((s) => s.split("___").length === 2, "prompt phải có đúng một chỗ trống ___"),
    answer: accepted,
  }),
  z.object({
    type: z.literal("WORD_ORDER"),
    prompt: z.string().trim().default(""),
    options: z.array(text).min(3).max(12), // các mảnh theo đúng thứ tự (client tự xáo)
    answer: accepted,
  }),
  z.object({
    type: z.literal("ERROR_CORRECTION"),
    prompt: text.refine((s) => (s.match(/\[[^\]]+\]/g) ?? []).length === 4, "câu phải có đúng 4 phần [..]"),
    answer: z.object({ index: z.number().int().min(0).max(3), fix: accepted }),
  }),
  z.object({
    type: z.literal("TRANSFORM"),
    prompt: text, // câu gốc
    options: z.object({ instruction: text, start: z.string().trim().optional() }),
    answer: accepted,
  }),
  z.object({
    type: z.literal("MATCH"),
    prompt: z.string().trim().default(""),
    options: z
      .object({ left: z.array(text).min(3).max(6), right: z.array(text).min(3).max(6) })
      .refine((o) => o.left.length === o.right.length, "left và right phải cùng số phần tử"),
  }),
]);

export type ExerciseBody = z.infer<typeof exerciseBodySchema>;
export type Exercise = ExerciseBody & { id: string; explanation: string };

/** Câu trả lời người dùng: MC/FILL/TRANSFORM → chuỗi; WORD_ORDER → các mảnh; MATCH → chỉ số; ERROR → {index, fix}. */
export type ExerciseAnswer = string | string[] | number[] | { index: number; fix: string };

export const exerciseAnswerSchema = z.union([
  z.string().max(500),
  z.array(z.string().max(200)).max(20),
  z.array(z.number().int().min(0).max(20)).max(20),
  z.object({ index: z.number().int().min(0).max(3), fix: z.string().max(200) }),
]);

/** Đọc một dòng GrammarExercise trong DB thành Exercise có kiểu rõ ràng. */
export function toExercise(row: {
  id: string;
  type: string;
  prompt: string;
  options: unknown;
  answer: unknown;
  explanation: string;
}): Exercise | null {
  const body =
    row.type === "MATCH"
      ? { type: row.type, prompt: row.prompt, options: row.options }
      : { type: row.type, prompt: row.prompt, options: row.options ?? undefined, answer: row.answer };
  const r = exerciseBodySchema.safeParse(body);
  return r.success ? { ...r.data, id: row.id, explanation: row.explanation } : null;
}

/** Tách ExerciseBody thành cột options/answer để lưu DB. */
export function toDbColumns(b: ExerciseBody): { options: unknown; answer: unknown } {
  switch (b.type) {
    case "MULTIPLE_CHOICE":
      return { options: b.options, answer: b.answer };
    case "FILL_BLANK":
      return { options: null, answer: b.answer };
    case "WORD_ORDER":
      return { options: b.options, answer: b.answer };
    case "ERROR_CORRECTION":
      return { options: null, answer: b.answer };
    case "TRANSFORM":
      return { options: b.options, answer: b.answer };
    case "MATCH":
      return { options: b.options, answer: b.options.left.map((_, i) => i) };
  }
}
