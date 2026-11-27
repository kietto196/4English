// Nạp một bộ từ hệ thống từ file CSV.
//
//   npm run import:deck -- tu-vung.csv --title "TOEIC: Ngân hàng" --category TOEIC --level "TOEIC 600"
//
// Cột CSV (dòng đầu là tiêu đề): term, meaningVi, phonetic, partOfSpeech, example, exampleVi
// (tuỳ chọn thêm: meaningEn, synonyms — các từ đồng nghĩa cách nhau bởi dấu "|").
// Tuỳ chọn: --slug (mặc định lấy từ tên file) --title --description --category --level --topic --emoji
//           --save   ghi thêm file JSON vào content/decks/ để seed lại sau này
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";
import { parseCsvRecords } from "@/lib/csv";
import { DECK_CATEGORIES, deckFileSchema, PARTS_OF_SPEECH, type DeckCategory } from "@/lib/content/schema";
import { upsertSystemDeck } from "@/lib/content/sync";
import { createScriptClient } from "./db";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    slug: { type: "string" },
    title: { type: "string" },
    description: { type: "string" },
    category: { type: "string", default: "TOPIC" },
    level: { type: "string", default: "Chung" },
    topic: { type: "string", default: "Chủ đề" },
    emoji: { type: "string", default: "📘" },
    save: { type: "boolean", default: false },
  },
});

const file = positionals[0];
if (!file) {
  console.error('Cách dùng: npm run import:deck -- <file.csv> [--title "..."] [--category TOEIC] [--save]');
  process.exit(1);
}
if (!DECK_CATEGORIES.includes(values.category as DeckCategory)) {
  console.error(`❌ --category phải là một trong: ${DECK_CATEGORIES.join(", ")}`);
  process.exit(1);
}

const slug =
  values.slug ??
  basename(file)
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const { headers, records } = parseCsvRecords(readFileSync(file, "utf8"));
const col = (name: string) => headers.find((h) => h.toLowerCase() === name.toLowerCase()) ?? name;
for (const required of ["term", "meaningVi"]) {
  if (!headers.some((h) => h.toLowerCase() === required.toLowerCase())) {
    console.error(`❌ Thiếu cột "${required}". Các cột tìm thấy: ${headers.join(", ")}`);
    process.exit(1);
  }
}

const seen = new Set<string>();
const words = [];
const sourceLine: number[] = []; // dòng trong file CSV tương ứng với từng từ
const rowErrors: string[] = [];
for (const [i, r] of records.entries()) {
  const line = i + 2;
  const term = r[col("term")];
  if (!term) continue;
  if (seen.has(term.toLowerCase())) {
    console.warn(`⚠️  Dòng ${line}: bỏ qua "${term}" (trùng)`);
    continue;
  }
  seen.add(term.toLowerCase());
  sourceLine.push(line);
  const pos = (r[col("partOfSpeech")] || "phrase").toLowerCase();
  words.push({
    term,
    meaningVi: r[col("meaningVi")],
    phonetic: r[col("phonetic")] || "",
    partOfSpeech: (PARTS_OF_SPEECH as readonly string[]).includes(pos) ? pos : "phrase",
    meaningEn: r[col("meaningEn")] || undefined,
    example: r[col("example")] || "",
    exampleVi: r[col("exampleVi")] || "",
    synonyms: (r[col("synonyms")] || "")
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean),
  });
}

const parsed = deckFileSchema.safeParse({
  slug,
  title: values.title ?? slug,
  description: values.description ?? `Bộ từ nhập từ ${basename(file)}`,
  category: values.category,
  level: values.level,
  topic: values.topic,
  emoji: values.emoji,
  words,
});
if (!parsed.success) {
  for (const issue of parsed.error.issues) {
    const [, idx, field] = issue.path;
    rowErrors.push(
      typeof idx === "number"
        ? `Dòng ${sourceLine[idx]} (${words[idx]?.term}) › ${String(field)}: ${issue.message}`
        : `${issue.path.join(".")}: ${issue.message}`,
    );
  }
  for (const e of rowErrors) console.error(`❌ ${e}`);
  console.error(`\nKhông nạp: ${rowErrors.length} lỗi. Sửa file CSV rồi chạy lại.`);
  process.exit(1);
}

const db = createScriptClient();
upsertSystemDeck(db, parsed.data)
  .then((st) => {
    console.log(
      `✅ Đã nạp bộ "${parsed.data.title}" (${parsed.data.words.length} từ, mới ${st.created}, sửa ${st.updated}), slug: ${slug}`,
    );
    if (values.save) {
      const out = join("content", "decks", `${slug}.json`);
      writeFileSync(out, JSON.stringify(parsed.data, null, 2) + "\n");
      console.log(`💾 Đã ghi ${out}`);
    }
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
