import { describe, expect, it } from "vitest";
import { normalizePhonetic, parseDictionaryResponse } from "@/lib/dictionary";
import { analyzeCsvImport } from "@/lib/csv-import";
import { deckInputSchema } from "@/lib/validation/deck";

describe("dictionary", () => {
  it("normalizePhonetic đưa về dạng /…/", () => {
    expect(normalizePhonetic("[həˈləʊ]")).toBe("/həˈləʊ/");
    expect(normalizePhonetic("həˈləʊ")).toBe("/həˈləʊ/");
    expect(normalizePhonetic(" /haɪ/ ")).toBe("/haɪ/");
    expect(normalizePhonetic("")).toBeUndefined();
  });

  const sample = [
    {
      phonetic: "/həˈləʊ/",
      phonetics: [
        { audio: "" },
        { text: "/həˈləʊ/", audio: "https://x/hello-uk.mp3" },
        { text: "/həˈloʊ/", audio: "https://x/hello-us.mp3" },
      ],
      meanings: [{ partOfSpeech: "exclamation" }, { partOfSpeech: "noun" }],
    },
  ];

  it("ưu tiên audio và phiên âm đúng accent", () => {
    expect(parseDictionaryResponse(sample, "en-US")).toEqual({
      phonetic: "/həˈloʊ/",
      partOfSpeech: "interjection",
      audioUrl: "https://x/hello-us.mp3",
    });
    expect(parseDictionaryResponse(sample, "en-GB").audioUrl).toBe("https://x/hello-uk.mp3");
  });

  it("xử lý dữ liệu không hợp lệ", () => {
    expect(parseDictionaryResponse({ title: "No Definitions Found" })).toEqual({});
    expect(parseDictionaryResponse([])).toEqual({});
  });
});

describe("analyzeCsvImport", () => {
  it("đọc theo tiêu đề cột, báo lỗi theo dòng, bỏ qua từ trùng", () => {
    const csv = [
      "term,meaningVi,phonetic,partOfSpeech,example,exampleVi",
      "negotiate,đàm phán,həˈɡəʊ,v,,",
      "deal,,,noun,,",
      "Negotiate,trùng,,,,",
      "budget,ngân sách,,noun,,",
    ].join("\n");
    const r = analyzeCsvImport(csv, ["budget"]);
    expect(r.rows.map((x) => x.term)).toEqual(["negotiate"]);
    expect(r.rows[0].partOfSpeech).toBe("verb");
    expect(r.rows[0].phonetic).toBe("/həˈɡəʊ/");
    expect(r.errors).toEqual([{ line: 3, message: "thiếu nghĩa tiếng Việt" }]);
    expect(r.duplicates.map((d) => d.line)).toEqual([4, 5]);
  });

  it("dán từ Excel (tab, không có dòng tiêu đề, 2 cột)", () => {
    const r = analyzeCsvImport("apple\ttáo\npear\tlê");
    expect(r.rows).toHaveLength(2);
    expect(r.rows[1]).toMatchObject({ term: "pear", meaningVi: "lê" });
    expect(r.errors).toEqual([]);
  });

  it("tiêu đề tiếng Việt và thiếu cột nghĩa", () => {
    expect(analyzeCsvImport("Từ,Nghĩa\ncat,mèo").rows[0]).toMatchObject({ term: "cat", meaningVi: "mèo" });
    expect(analyzeCsvImport("term,phonetic\ncat,/kæt/").errors[0].message).toMatch(/meaningVi/);
  });
});

describe("deckInputSchema", () => {
  const word = { term: "cat", meaningVi: "mèo" };
  it("chuẩn hoá giá trị rỗng và đặt emoji mặc định", () => {
    const d = deckInputSchema.parse({
      title: " Thú cưng ",
      words: [{ ...word, phonetic: "", audioUrl: "javascript:x" }],
    });
    expect(d.title).toBe("Thú cưng");
    expect(d.emoji).toBe("📘");
    expect(d.words[0].phonetic).toBeNull();
    expect(d.words[0].audioUrl).toBeNull();
  });
  it("từ chối bộ rỗng, thiếu tên và từ trùng", () => {
    expect(deckInputSchema.safeParse({ title: "x", words: [] }).success).toBe(false);
    expect(deckInputSchema.safeParse({ title: " ", words: [word] }).success).toBe(false);
    const dup = deckInputSchema.safeParse({ title: "x", words: [word, { ...word, term: "CAT" }] });
    expect(dup.success).toBe(false);
    expect(dup.error!.issues[0].path).toEqual(["words", 1, "term"]);
  });
});
