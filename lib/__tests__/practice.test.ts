import { describe, expect, it } from "vitest";
import {
  buildCloze,
  buildOptions,
  charDiff,
  isCorrectAnswer,
  letterMask,
  normalizeAnswer,
  type OptionWord,
} from "@/lib/practice/answer";
import { dayKey } from "@/lib/date";

describe("so khớp đáp án gõ tay", () => {
  it("không phân biệt hoa thường, bỏ khoảng trắng thừa và dấu câu cuối", () => {
    expect(normalizeAnswer("  Look   After. ")).toBe("look after");
    expect(isCorrectAnswer("NEGOTIATE ", ["negotiate"])).toBe(true);
    expect(isCorrectAnswer("don’t", ["don't"])).toBe(true);
    expect(isCorrectAnswer("", ["a"])).toBe(false);
    expect(isCorrectAnswer("negociate", ["negotiate"])).toBe(false);
  });

  it("charDiff đánh dấu ký tự sai và thiếu", () => {
    const d = charDiff("negociat", "negotiate");
    expect(d.map((c) => (c.ok ? "." : "x")).join("")).toBe("....x...x");
  });

  it("letterMask", () => {
    expect(letterMask("cat")).toBe("_ _ _");
    expect(letterMask("cat", 1)).toBe("c _ _");
    expect(letterMask("set up", 0)).toBe("_ _ _   _ _");
  });
});

describe("buildCloze", () => {
  it("che đúng dạng biến thể trong câu và chấp nhận cả dạng gốc", () => {
    const c = buildCloze("negotiate", "The two companies negotiated a new contract.")!;
    expect(c.before).toBe("The two companies ");
    expect(c.after).toBe(" a new contract.");
    expect(c.answer).toBe("negotiated");
    expect(isCorrectAnswer("negotiated", c.accepted)).toBe(true);
    expect(isCorrectAnswer("negotiate", c.accepted)).toBe(true);
  });

  it("trả null khi câu không chứa từ", () => {
    expect(buildCloze("deadline", "No match here.")).toBeNull();
    expect(buildCloze("deadline", null)).toBeNull();
  });
});

describe("buildOptions", () => {
  const w = (id: string, term: string, pos = "noun", meaningVi = term + "-vi"): OptionWord => ({
    id,
    term,
    meaningVi,
    partOfSpeech: pos,
  });
  const target = w("1", "apple");
  const pool = [
    target,
    w("2", "pear"),
    w("3", "run", "verb"),
    w("4", "plum"),
    w("5", "grape"),
    w("6", "fig"),
  ];

  it("4 lựa chọn, có đáp án đúng, không trùng, ưu tiên cùng loại từ", () => {
    const opts = buildOptions(target, pool, "meaningVi");
    expect(opts).toHaveLength(4);
    expect(opts.map((o) => o.id)).toContain("1");
    expect(new Set(opts.map((o) => o.meaningVi)).size).toBe(4);
    expect(opts.every((o) => o.partOfSpeech === "noun")).toBe(true);
  });

  it("bỏ đáp án nhiễu có nội dung trùng đáp án đúng", () => {
    const opts = buildOptions(target, [target, w("9", "x", "noun", "apple-vi"), w("2", "pear")], "meaningVi");
    expect(opts.map((o) => o.id).sort()).toEqual(["1", "2"]);
  });
});

describe("dayKey", () => {
  it("theo múi giờ người dùng", () => {
    const d = new Date("2026-11-27T18:30:00Z"); // 01:30 ngày 28 ở Việt Nam
    expect(dayKey(d, "Asia/Ho_Chi_Minh")).toBe("2026-11-28");
    expect(dayKey(d, "UTC")).toBe("2026-11-27");
    expect(dayKey(d, "Not/AZone")).toBe("2026-11-28");
  });
});
