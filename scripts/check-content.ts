// Kiểm tra chất lượng dữ liệu trong content/. Chạy: npm run content:check [-- decks/ten-file.json]
import { loadContent } from "@/lib/content/load";

const only = process.argv.slice(2).map((a) => a.replace(/^content\//, ""));
const report = loadContent();
const filter = (msg: string) => only.length === 0 || only.some((o) => msg.startsWith(o));

const errors = report.errors.filter(filter);
const warnings = report.warnings.filter(filter);
const words = report.decks.reduce((n, d) => n + d.words.length, 0);

for (const w of warnings) console.warn(`⚠️  ${w}`);
for (const e of errors) console.error(`❌ ${e}`);
const exercises = report.grammar.reduce((n, t) => n + t.exercises.length, 0);
console.log(
  `\n${report.decks.length} bộ từ · ${words} từ · ${report.paths.length} lộ trình · ` +
    `${report.grammar.length} chủ đề ngữ pháp · ${exercises} bài tập`,
);

if (errors.length) {
  console.error(`\n${errors.length} lỗi.`);
  process.exit(1);
}
console.log("✅ Dữ liệu hợp lệ.");
