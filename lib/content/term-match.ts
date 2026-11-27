// Tìm từ cần học trong câu ví dụ, chấp nhận biến thể đơn giản (s/es/ed/ing…).
// Dùng cho: kiểm tra chất lượng dữ liệu, chế độ "Điền từ vào câu" (che từ trong câu).

const VOWELS = "aeiou";

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Các dạng biến thể thường gặp của MỘT từ (không xử lý động từ bất quy tắc). */
export function inflections(word: string): string[] {
  const w = word.toLowerCase();
  const out = new Set<string>([w, w + "s", w + "es", w + "ed", w + "d", w + "ing", w + "er", w + "ly"]);
  if (w.endsWith("e")) {
    out.add(w.slice(0, -1) + "ing");
    out.add(w.slice(0, -1) + "er");
  }
  if (w.endsWith("y") && w.length > 2 && !VOWELS.includes(w[w.length - 2])) {
    const stem = w.slice(0, -1);
    out.add(stem + "ies");
    out.add(stem + "ied");
    out.add(stem + "ier");
    out.add(stem + "ily");
  }
  if (w.endsWith("ie")) out.add(w.slice(0, -2) + "ying");
  // Nhân đôi phụ âm cuối: stop → stopped, stopping
  const last = w[w.length - 1];
  if (w.length >= 3 && !VOWELS.includes(last) && !"wxy".includes(last) && VOWELS.includes(w[w.length - 2])) {
    out.add(w + last + "ed");
    out.add(w + last + "ing");
    out.add(w + last + "er");
  }
  return [...out];
}

/** Regex khớp term (hoặc biến thể của từ đầu tiên với cụm từ) như một từ độc lập. */
export function termRegex(term: string): RegExp {
  const words = term.trim().split(/\s+/);
  const head = inflections(words[0]).map(escapeRegex).join("|");
  const tail = words
    .slice(1)
    .map((w) => `\\s+${escapeRegex(w.toLowerCase())}`)
    .join("");
  // Biên từ: không có chữ cái/dấu gạch nối dính liền hai bên.
  return new RegExp(`(?<![A-Za-z-])(?:${head})${tail}(?![A-Za-z-])`, "i");
}

/** Vị trí từ cần học trong câu, hoặc null nếu không tìm thấy. */
export function findTerm(term: string, sentence: string): { index: number; match: string } | null {
  const m = termRegex(term).exec(sentence);
  return m ? { index: m.index, match: m[0] } : null;
}
