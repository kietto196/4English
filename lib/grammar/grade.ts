// Chấm bài tập ngữ pháp — hàm thuần, dùng chung cho client (phản hồi ngay) và server (ghi kết quả).
import type { Exercise, ExerciseAnswer } from "@/lib/grammar/types";

const CONTRACTIONS: [RegExp, string][] = [
  [/\bwon't\b/g, "will not"],
  [/\bshan't\b/g, "shall not"],
  [/\bcan't\b/g, "can not"],
  [/\bcannot\b/g, "can not"],
  [/\bain't\b/g, "is not"],
  [/n't\b/g, " not"],
  [/'re\b/g, " are"],
  [/'ve\b/g, " have"],
  [/'ll\b/g, " will"],
  [/\bi'm\b/g, "i am"],
];

/**
 * Chuẩn hoá câu trả lời để so khớp: bỏ hoa/thường, khoảng trắng thừa, dấu câu cuối câu,
 * thống nhất dấu nháy và mở rộng dạng viết tắt không mơ hồ (I've = I have, don't = do not).
 * 's và 'd mơ hồ (is/has, had/would) nên giữ nguyên — người soạn liệt kê cả hai dạng nếu cần.
 */
export function normalizeAnswer(raw: string): string {
  let s = raw
    .normalize("NFKC")
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .trim();
  for (const [re, to] of CONTRACTIONS) s = s.replace(re, to);
  return s
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/[.!?;:,]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesAny(input: string, accepted: string[]): boolean {
  const n = normalizeAnswer(input);
  if (!n) return false;
  return accepted.some((a) => normalizeAnswer(a) === n);
}

/** Tách câu sửa lỗi "She [have] been here [since] ..." thành các đoạn thường / đoạn gạch chân. */
export function splitErrorSentence(prompt: string): { text: string; part: number | null }[] {
  const out: { text: string; part: number | null }[] = [];
  let part = 0;
  for (const piece of prompt.split(/(\[[^\]]+\])/)) {
    if (!piece) continue;
    if (piece.startsWith("[")) out.push({ text: piece.slice(1, -1), part: part++ });
    else out.push({ text: piece, part: null });
  }
  return out;
}

export function gradeExercise(ex: Exercise, answer: ExerciseAnswer): boolean {
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
      return typeof answer === "string" && answer === ex.answer;
    case "FILL_BLANK":
    case "TRANSFORM":
      return typeof answer === "string" && matchesAny(answer, ex.answer);
    case "WORD_ORDER":
      return Array.isArray(answer) && matchesAny(answer.map(String).join(" "), ex.answer);
    case "ERROR_CORRECTION":
      return (
        typeof answer === "object" &&
        answer !== null &&
        !Array.isArray(answer) &&
        answer.index === ex.answer.index &&
        matchesAny(answer.fix, ex.answer.fix)
      );
    case "MATCH":
      // answer[i] = chỉ số vế phải (theo thứ tự gốc) được nối với vế trái i
      return (
        Array.isArray(answer) &&
        answer.length === ex.options.left.length &&
        answer.every((r, i) => r === i)
      );
  }
}

/** Đáp án đúng để hiển thị sau khi trả lời. */
export function correctAnswerText(ex: Exercise): string {
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
      return ex.answer;
    case "FILL_BLANK":
    case "TRANSFORM":
    case "WORD_ORDER":
      return ex.answer[0];
    case "ERROR_CORRECTION": {
      const wrong = splitErrorSentence(ex.prompt).find((p) => p.part === ex.answer.index)?.text ?? "";
      return `${wrong} → ${ex.answer.fix[0]}`;
    }
    case "MATCH":
      return ex.options.left.map((l, i) => `${l} ${ex.options.right[i]}`).join(" · ");
  }
}
