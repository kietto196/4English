// Logic thuần cho các chế độ luyện tập: so khớp đáp án, so sánh từng ký tự, đáp án nhiễu, câu điền từ.
import { findTerm, inflections } from "@/lib/content/term-match";

/** Chuẩn hoá câu trả lời gõ tay: chữ thường, bỏ khoảng trắng thừa, thống nhất dấu nháy. */
export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?,;:]+$/g, "")
    .trim();
}

export function isCorrectAnswer(input: string, accepted: string[]): boolean {
  const a = normalizeAnswer(input);
  return a.length > 0 && accepted.some((x) => normalizeAnswer(x) === a);
}

export type CharDiff = { char: string; ok: boolean }[];

/** So sánh từng ký tự câu trả lời với đáp án (để tô đỏ ký tự sai). */
export function charDiff(input: string, expected: string): CharDiff {
  const a = normalizeAnswer(input);
  const e = expected.toLowerCase();
  const len = Math.max(a.length, e.length);
  const out: CharDiff = [];
  for (let i = 0; i < len; i++) {
    const ch = a[i];
    if (ch === undefined) out.push({ char: "_", ok: false });
    else out.push({ char: ch, ok: ch === e[i] });
  }
  return out;
}

/** Mẫu gợi ý dạng "_ _ _ _" (giữ khoảng trắng/gạch nối), mở dần `revealed` ký tự đầu. */
export function letterMask(term: string, revealed = 0): string {
  let shown = 0;
  return [...term]
    .map((ch) => {
      if (/[\s\-']/.test(ch)) return ch === " " ? "  " : ch;
      return shown++ < revealed ? ch : "_";
    })
    .join(" ")
    .replace(/ {3,}/g, "   ");
}

export function countLetters(term: string): number {
  return [...term].filter((c) => /[A-Za-z]/.test(c)).length;
}

export type ClozeTask = { before: string; after: string; answer: string; accepted: string[] };

/** Che từ cần học trong câu ví dụ. Chấp nhận cả dạng gốc lẫn dạng biến thể dùng trong câu. */
export function buildCloze(term: string, example: string | null | undefined): ClozeTask | null {
  if (!example) return null;
  const m = findTerm(term, example);
  if (!m) return null;
  const words = term.trim().split(/\s+/);
  const accepted = new Set([m.match, term]);
  // dạng biến thể khác của từ đầu tiên chỉ được chấp nhận nếu đúng như trong câu → giữ m.match.
  if (words.length === 1 && inflections(term).includes(m.match.toLowerCase()))
    accepted.add(m.match.toLowerCase());
  return {
    before: example.slice(0, m.index),
    after: example.slice(m.index + m.match.length),
    answer: m.match,
    accepted: [...accepted],
  };
}

export function shuffle<T>(arr: readonly T[], random: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type OptionWord = { id: string; term: string; meaningVi: string; partOfSpeech: string | null };

/**
 * 4 lựa chọn cho câu trắc nghiệm: đáp án đúng + 3 đáp án nhiễu từ `pool`,
 * ưu tiên cùng loại từ, không trùng nội dung hiển thị.
 */
export function buildOptions(
  target: OptionWord,
  pool: OptionWord[],
  show: "term" | "meaningVi",
  count = 4,
  random: () => number = Math.random,
): OptionWord[] {
  const label = (w: OptionWord) => normalizeAnswer(w[show]);
  const seen = new Set([label(target)]);
  const candidates = shuffle(
    pool.filter((w) => w.id !== target.id),
    random,
  ).sort(
    (a, b) => Number(b.partOfSpeech === target.partOfSpeech) - Number(a.partOfSpeech === target.partOfSpeech),
  );
  const picked: OptionWord[] = [];
  for (const w of candidates) {
    if (picked.length >= count - 1) break;
    const l = label(w);
    if (seen.has(l)) continue;
    seen.add(l);
    picked.push(w);
  }
  return shuffle([target, ...picked], random);
}
