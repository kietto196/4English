import { describe, expect, it } from "vitest";
import { StudyEngine, taskWords } from "@/lib/practice/session";
import type { SessionWord } from "@/lib/practice/types";

const word = (i: number): SessionWord => ({
  id: `w${i}`,
  term: `word${i}`,
  phonetic: null,
  partOfSpeech: "noun",
  meaningVi: `nghĩa ${i}`,
  meaningEn: null,
  example: `This is word${i} in a sentence.`,
  exampleVi: null,
  audioUrl: null,
  card: null,
});
const words = (n: number) => Array.from({ length: n }, (_, i) => word(i));

/** Trả lời hết hàng đợi; `wrongOnce` = các từ sai ở lần gặp đầu tiên. */
function run(engine: StudyEngine, wrongOnce: Set<string> = new Set()) {
  const seen = new Set<string>();
  let guard = 0;
  while (!engine.finished && guard++ < 500) {
    const ids = taskWords(engine.current!);
    engine.submit(
      ids.map((id) => {
        const wrong = wrongOnce.has(id) && !seen.has(id);
        seen.add(id);
        return { wordId: id, correct: !wrong, grade: wrong ? 1 : 3 };
      }),
    );
  }
  return guard;
}

describe("StudyEngine — học từ mới", () => {
  it("mỗi từ phải đúng 2 lần; bắt đầu bằng 1 lượt nối từ khi có ≥ 4 từ", () => {
    const e = new StudyEngine({ kind: "learn", mode: "mixed", words: words(8), pool: [] });
    expect(e.current?.kind).toBe("match");
    run(e);
    for (let i = 0; i < 8; i++) expect(e.correctCount.get(`w${i}`)).toBe(2);
    expect(e.progress).toBe(1);
  });

  it("từ sai được đưa lại hàng đợi đến khi đủ 2 lần đúng", () => {
    const e = new StudyEngine({ kind: "learn", mode: "mixed", words: words(3), pool: [] });
    expect(e.current?.kind).toBe("quiz"); // < 4 từ: không nối từ
    run(e, new Set(["w1"]));
    expect(e.correctCount.get("w1")).toBe(2);
    expect(e.mistakes.get("w1")).toBe(1);
    expect(e.answers).toBe(7); // 3×2 đúng + 1 sai
  });
});

describe("StudyEngine — luyện tập / ôn tập", () => {
  it("mỗi từ 1 câu theo dạng đã chọn", () => {
    const e = new StudyEngine({ kind: "practice", mode: "typing", words: words(5), pool: [] });
    expect(e.queue.map((t) => t.kind)).toEqual(Array(5).fill("typing"));
    run(e);
    expect(e.answers).toBe(5);
  });

  it("sai thì gặp lại đúng 1 lần", () => {
    const e = new StudyEngine({ kind: "review", mode: "flashcard", words: words(4), pool: [] });
    run(e, new Set(["w2"]));
    expect(e.answers).toBe(5);
    expect(e.finished).toBe(true);
  });

  it("nối từ chia nhóm tối đa 6, không để nhóm cuối quá nhỏ", () => {
    const e = new StudyEngine({ kind: "practice", mode: "match", words: words(13), pool: [] });
    expect(e.queue.map((t) => taskWords(t).length)).toEqual([6, 7]);
  });

  it("trắc nghiệm có 4 lựa chọn lấy từ pool, chứa đáp án đúng", () => {
    const pool = words(10).map((w) => ({
      ...w,
      id: `p${w.id}`,
      term: `p${w.term}`,
      meaningVi: `p${w.meaningVi}`,
    }));
    const e = new StudyEngine({ kind: "practice", mode: "quiz", words: words(2), pool });
    const t = e.current!;
    if (t.kind !== "quiz") throw new Error("expected quiz");
    expect(t.options).toHaveLength(4);
    expect(t.options.map((o) => o.id)).toContain(t.wordId);
  });

  it("điền từ dùng câu ví dụ, không có câu ví dụ thì chuyển sang gõ từ", () => {
    const noExample = { ...word(1), example: null };
    const e = new StudyEngine({ kind: "practice", mode: "cloze", words: [word(0), noExample], pool: [] });
    expect(e.queue.map((t) => t.kind)).toEqual(["cloze", "typing"]);
  });
});
