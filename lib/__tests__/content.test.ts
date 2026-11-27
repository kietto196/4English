import { describe, expect, it } from "vitest";
import { findTerm, inflections } from "@/lib/content/term-match";
import { normalizeSearch, wordSearchText } from "@/lib/text";
import { parseCsv, parseCsvRecords, toCsv } from "@/lib/csv";
import { memoryLevel } from "@/lib/srs/level";
import { deckFileSchema } from "@/lib/content/schema";

describe("findTerm", () => {
  it.each([
    ["negotiate", "They negotiated a better price.", "negotiated"],
    ["negotiate", "She is negotiating with the supplier.", "negotiating"],
    ["company", "Many companies hire interns.", "companies"],
    ["study", "He studied all night.", "studied"],
    ["plan", "We planned the trip carefully.", "planned"],
    ["box", "Put the boxes here.", "boxes"],
    ["set up", "They set up a new office.", "set up"],
    ["look after", "She is looking after her brother.", "looking after"],
    ["Deadline", "Before the deadline, check again.", "deadline"],
  ])("%s trong câu", (term, sentence, expected) => {
    expect(findTerm(term, sentence)?.match.toLowerCase()).toBe(expected);
  });

  it("không khớp một phần của từ khác", () => {
    expect(findTerm("art", "The party started late.")).toBeNull();
    expect(findTerm("plan", "The planet is far away.")).toBeNull();
  });

  it("không chấp nhận dạng bất quy tắc", () => {
    expect(findTerm("go", "They went home.")).toBeNull();
  });

  it("inflections bao gồm dạng bỏ e và nhân đôi phụ âm", () => {
    expect(inflections("make")).toContain("making");
    expect(inflections("stop")).toContain("stopping");
  });
});

describe("normalizeSearch", () => {
  it("bỏ dấu tiếng Việt và đ", () => {
    expect(normalizeSearch("  Đàm   PHÁN, thương lượng ")).toBe("dam phan, thuong luong");
  });
  it("wordSearchText gộp term và nghĩa", () => {
    expect(wordSearchText({ term: "Negotiate", meaningVi: "đàm phán" })).toContain("negotiate | dam phan");
  });
});

describe("csv", () => {
  it("đọc ngoặc kép, dấu phẩy và xuống dòng trong ô", () => {
    const rows = parseCsv(
      'term,meaningVi\n"set up","thành lập, cài đặt"\n"quote","nói ""xin chào""\nrồi đi"\n',
    );
    expect(rows).toEqual([
      ["term", "meaningVi"],
      ["set up", "thành lập, cài đặt"],
      ["quote", 'nói "xin chào"\nrồi đi'],
    ]);
  });
  it("tự nhận tab khi dán từ Excel", () => {
    expect(parseCsv("a\tb\n1\t2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
  it("parseCsvRecords + toCsv khứ hồi", () => {
    const csv = toCsv([
      ["term", "meaningVi"],
      ["deal", 'thoả thuận, "giao kèo"'],
    ]);
    const { records } = parseCsvRecords(csv);
    expect(records[0]).toEqual({ term: "deal", meaningVi: 'thoả thuận, "giao kèo"' });
  });
});

describe("memoryLevel", () => {
  it.each([
    [null, 0],
    [{ state: "NEW", intervalDays: 0 }, 0],
    [{ state: "LEARNING", intervalDays: 0 }, 1],
    [{ state: "RELEARNING", intervalDays: 5 }, 1],
    [{ state: "REVIEW", intervalDays: 1 }, 2],
    [{ state: "REVIEW", intervalDays: 3 }, 3],
    [{ state: "REVIEW", intervalDays: 7 }, 4],
    [{ state: "REVIEW", intervalDays: 21 }, 5],
  ] as const)("%o → %i", (card, level) => {
    expect(memoryLevel(card)).toBe(level);
  });
});

describe("deckFileSchema", () => {
  const word = {
    term: "deadline",
    phonetic: "/ˈdedlaɪn/",
    partOfSpeech: "noun",
    meaningVi: "hạn chót",
    example: "The deadline is Friday.",
    exampleVi: "Hạn chót là thứ Sáu.",
  };
  const deck = {
    slug: "x",
    title: "X",
    description: "d",
    category: "TOEIC",
    level: "TOEIC 450",
    topic: "t",
    emoji: "🏢",
    words: [word],
  };
  it("báo lỗi câu ví dụ không chứa từ và từ trùng", () => {
    const r = deckFileSchema.safeParse({
      ...deck,
      words: [word, { ...word, term: "Deadline" }, { ...word, term: "meeting" }],
    });
    expect(r.success).toBe(false);
    const msgs = r.error!.issues.map((i) => i.message).join("\n");
    expect(msgs).toMatch(/trùng/);
    expect(msgs).toMatch(/không chứa "meeting"/);
  });
  it("chấp nhận bộ từ hợp lệ", () => {
    expect(deckFileSchema.safeParse(deck).success).toBe(true);
  });
});
