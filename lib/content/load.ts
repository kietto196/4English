import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadGrammar, type GrammarTopicFile } from "@/lib/content/grammar";
import { deckFileSchema, pathFileSchema, type DeckFile, type PathFile } from "@/lib/content/schema";

export type ContentReport = {
  decks: DeckFile[];
  paths: PathFile[];
  grammar: GrammarTopicFile[];
  errors: string[];
  warnings: string[];
};

function readJsonDir(dir: string): { file: string; data: unknown; error?: string }[] {
  let files: string[] = [];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".exercises.json"));
  } catch {
    return [];
  }
  return files.sort().map((file) => {
    try {
      return { file, data: JSON.parse(readFileSync(join(dir, file), "utf8")) };
    } catch (e) {
      return { file, data: null, error: `JSON không hợp lệ: ${(e as Error).message}` };
    }
  });
}

/** Đọc và kiểm tra toàn bộ content/. Không ném lỗi — trả về danh sách lỗi để in ra. */
export function loadContent(root = join(process.cwd(), "content")): ContentReport {
  const report: ContentReport = { decks: [], paths: [], grammar: [], errors: [], warnings: [] };

  for (const { file, data, error } of readJsonDir(join(root, "decks"))) {
    if (error) {
      report.errors.push(`decks/${file}: ${error}`);
      continue;
    }
    const r = deckFileSchema.safeParse(data);
    if (!r.success) {
      for (const i of r.error.issues) report.errors.push(`decks/${file} › ${i.path.join(".")}: ${i.message}`);
      continue;
    }
    const n = r.data.words.length;
    if ((n < 20 || n > 30) && r.data.category !== "CUSTOM") {
      report.warnings.push(`decks/${file}: có ${n} từ (khuyến nghị 20–30)`);
    }
    report.decks.push(r.data);
  }

  const slugs = new Map<string, number>();
  for (const d of report.decks) slugs.set(d.slug, (slugs.get(d.slug) ?? 0) + 1);
  for (const [slug, n] of slugs) if (n > 1) report.errors.push(`slug bộ từ "${slug}" bị trùng ${n} lần`);

  for (const { file, data, error } of readJsonDir(join(root, "paths"))) {
    if (error) {
      report.errors.push(`paths/${file}: ${error}`);
      continue;
    }
    const r = pathFileSchema.safeParse(data);
    if (!r.success) {
      for (const i of r.error.issues) report.errors.push(`paths/${file} › ${i.path.join(".")}: ${i.message}`);
      continue;
    }
    for (const s of r.data.stages)
      for (const slug of s.decks)
        if (!slugs.has(slug))
          report.errors.push(`paths/${file}: chặng "${s.title}" tham chiếu bộ từ không tồn tại "${slug}"`);
    report.paths.push(r.data);
  }

  const g = loadGrammar(join(root, "grammar"));
  report.grammar = g.topics;
  report.errors.push(...g.errors);

  return report;
}
