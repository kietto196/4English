// Đọc và kiểm tra nội dung ngữ pháp: content/grammar/<tên>.md (front-matter) + <tên>.exercises.json.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { exerciseBodySchema, GRAMMAR_GOALS, GRAMMAR_LEVELS } from "@/lib/grammar/types";
import { parseLesson } from "@/lib/grammar/markdown";
import { normalizeAnswer, splitErrorSentence } from "@/lib/grammar/grade";

export const MIN_EXERCISES = 12;

const text = z.string().trim().min(1);

export const topicMetaSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, "slug chỉ gồm a-z, 0-9, dấu -")
    .refine((s) => s !== "review"),
  title: text.max(80),
  titleEn: text.max(80),
  level: z.enum(GRAMMAR_LEVELS),
  stage: z.coerce.number().int().min(1).max(6),
  category: text.max(40),
  goals: z.array(z.enum(GRAMMAR_GOALS)).min(1),
  order: z.coerce.number().int().min(0),
  summary: text.max(200),
});

export const exerciseFileSchema = z.array(
  z.intersection(
    z.object({
      key: z.string().regex(/^[a-z0-9-]+$/),
      explanation: text,
      difficulty: z.number().int().min(1).max(3).default(1),
    }),
    exerciseBodySchema,
  ),
);

export type GrammarTopicFile = z.infer<typeof topicMetaSchema> & {
  contentMd: string;
  exercises: z.infer<typeof exerciseFileSchema>;
};

/** Front-matter tối giản: "key: value" và mảng "[a, b]". */
export function parseFrontMatter(src: string): { meta: Record<string, unknown>; body: string } {
  const m = src.replace(/\r\n?/g, "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: src };
  const meta: Record<string, unknown> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z]+):\s*(.*)$/);
    if (!kv) continue;
    const v = kv[2].trim();
    meta[kv[1]] = /^\[.*\]$/.test(v)
      ? v
          .slice(1, -1)
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
      : v.replace(/^"(.*)"$/, "$1");
  }
  return { meta, body: m[2].trim() };
}

const REQUIRED_SECTIONS = ["Cách dùng", "Cấu trúc", "Ví dụ", "Lỗi thường gặp", "Tóm tắt"];

/** Kiểm tra thêm về chất lượng mà schema không bắt được. */
function qualityIssues(t: GrammarTopicFile): string[] {
  const issues: string[] = [];
  const blocks = parseLesson(t.contentMd);
  const h2 = blocks.filter((b) => b.kind === "h2").map((b) => (b as { text: string }).text);
  for (const s of REQUIRED_SECTIONS)
    if (!h2.some((h) => h.toLowerCase().includes(s.toLowerCase()))) issues.push(`thiếu mục "## ${s}…"`);
  if (!blocks.some((b) => b.kind === "examples")) issues.push("chưa có dòng ví dụ >> English :: Tiếng Việt");

  if (t.exercises.length < MIN_EXERCISES)
    issues.push(`chỉ có ${t.exercises.length} bài tập (tối thiểu ${MIN_EXERCISES})`);
  const types = new Set(t.exercises.map((e) => e.type));
  if (types.size < 3) issues.push("bài tập nên trộn ít nhất 3 dạng");

  const keys = new Set<string>();
  for (const e of t.exercises) {
    if (keys.has(e.key)) issues.push(`bài tập key "${e.key}" bị trùng`);
    keys.add(e.key);
    if (e.type === "MULTIPLE_CHOICE") {
      if (!e.options.includes(e.answer)) issues.push(`${e.key}: đáp án không nằm trong options`);
      if (new Set(e.options).size !== e.options.length) issues.push(`${e.key}: options bị trùng`);
    }
    if (
      e.type === "MATCH" &&
      (new Set(e.options.left.map((s) => s.trim())).size !== e.options.left.length ||
        new Set(e.options.right.map((s) => s.trim())).size !== e.options.right.length)
    )
      issues.push(`${e.key}: các vế nối bị trùng (dễ chấm sai)`);
    if (e.type === "WORD_ORDER" && normalizeAnswer(e.options.join(" ")) !== normalizeAnswer(e.answer[0]))
      issues.push(`${e.key}: các mảnh ghép lại không khớp answer[0]`);
    if (e.type === "ERROR_CORRECTION") {
      const wrong = splitErrorSentence(e.prompt).find((p) => p.part === e.answer.index)?.text ?? "";
      if (e.answer.fix.some((f) => normalizeAnswer(f) === normalizeAnswer(wrong)))
        issues.push(`${e.key}: phần sửa giống hệt phần sai`);
    }
  }
  return issues;
}

export function loadGrammar(dir: string): { topics: GrammarTopicFile[]; errors: string[] } {
  const topics: GrammarTopicFile[] = [];
  const errors: string[] = [];
  let files: string[] = [];
  try {
    files = readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .sort();
  } catch {
    return { topics, errors };
  }

  for (const file of files) {
    const where = `grammar/${file}`;
    const { meta, body } = parseFrontMatter(readFileSync(join(dir, file), "utf8"));
    const m = topicMetaSchema.safeParse(meta);
    if (!m.success) {
      for (const i of m.error.issues) errors.push(`${where} › ${i.path.join(".")}: ${i.message}`);
      continue;
    }
    const exFile = join(dir, file.replace(/\.md$/, ".exercises.json"));
    if (!existsSync(exFile)) {
      errors.push(`${where}: thiếu file bài tập ${file.replace(/\.md$/, ".exercises.json")}`);
      continue;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(exFile, "utf8"));
    } catch (e) {
      errors.push(`${where}: bài tập JSON không hợp lệ: ${(e as Error).message}`);
      continue;
    }
    const ex = exerciseFileSchema.safeParse(raw);
    if (!ex.success) {
      for (const i of ex.error.issues.slice(0, 5))
        errors.push(`${where} › bài tập ${i.path.join(".")}: ${i.message}`);
      continue;
    }
    const topic: GrammarTopicFile = { ...m.data, contentMd: body, exercises: ex.data };
    for (const issue of qualityIssues(topic)) errors.push(`${where}: ${issue}`);
    topics.push(topic);
  }

  const seen = new Map<string, number>();
  for (const t of topics) seen.set(t.slug, (seen.get(t.slug) ?? 0) + 1);
  for (const [slug, n] of seen) if (n > 1) errors.push(`slug ngữ pháp "${slug}" bị trùng ${n} lần`);
  return { topics, errors };
}
