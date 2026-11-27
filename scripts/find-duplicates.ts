// Liệt kê các từ xuất hiện ở nhiều bộ trong content/decks. Chạy: npm run content:dupes [-- slug1 slug2]
import { loadContent } from "@/lib/content/load";

const only = new Set(process.argv.slice(2));
const { decks } = loadContent();
const where = new Map<string, string[]>();
for (const d of decks)
  for (const w of d.words) {
    const k = w.term.toLowerCase();
    where.set(k, [...(where.get(k) ?? []), d.slug]);
  }
const dupes = [...where].filter(([, s]) => s.length > 1 && (only.size === 0 || s.some((x) => only.has(x))));
for (const [term, slugs] of dupes) console.log(`${term}: ${slugs.join(", ")}`);
console.log(dupes.length ? `\n${dupes.length} từ bị trùng giữa các bộ.` : "Không có từ trùng giữa các bộ.");
