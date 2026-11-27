import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";

// Kiểm tra dữ liệu thật trong content/ (AGENTS.md mục 11).
describe("content/", () => {
  const report = loadContent();

  it("không có lỗi dữ liệu", () => {
    expect(report.errors).toEqual([]);
  });

  it("đủ tối thiểu: 25 bộ từ × 20 từ, 4 lộ trình", () => {
    expect(report.decks.length).toBeGreaterThanOrEqual(25);
    for (const d of report.decks) expect(d.words.length, d.slug).toBeGreaterThanOrEqual(20);
    expect(report.paths.length).toBeGreaterThanOrEqual(4);
  });

  it("phủ đủ TOEIC, IELTS, THPT và 3000 từ thông dụng", () => {
    const cats = new Set(report.decks.map((d) => d.category));
    for (const c of ["TOEIC", "IELTS_ACADEMIC", "THPT", "COMMON_3000"]) expect(cats).toContain(c);
  });
});
