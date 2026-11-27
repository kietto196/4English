import { describe, expect, it } from "vitest";
import {
  applyPracticeResult,
  formatInterval,
  gradeFromResult,
  markKnown,
  newCard,
  previewIntervals,
  schedule,
  type SrsCard,
} from "@/lib/srs";

const NOW = new Date("2026-11-27T08:00:00Z");
const MIN = 60_000;
const DAY = 86_400_000;
const noFuzz = () => 0.5; // 0.95 + 0.5*0.1 = 1.0
const minutesUntil = (c: SrsCard) => (c.dueAt.getTime() - NOW.getTime()) / MIN;
const daysUntil = (c: SrsCard) => (c.dueAt.getTime() - NOW.getTime()) / DAY;

const review = (intervalDays: number, ease = 2.5): SrsCard => ({
  ...newCard(NOW),
  state: "REVIEW",
  intervalDays,
  ease,
  reps: 5,
  dueAt: NOW,
});

describe("NEW / LEARNING", () => {
  it("Again → bước 0, 1 phút", () => {
    const c = schedule(newCard(NOW), 1, NOW, noFuzz);
    expect(c.state).toBe("LEARNING");
    expect(c.step).toBe(0);
    expect(minutesUntil(c)).toBe(1);
    expect(c.reps).toBe(1);
  });

  it("Hard → giữ bước, trung bình bước hiện tại và bước kế (5.5 phút)", () => {
    const c = schedule(newCard(NOW), 2, NOW, noFuzz);
    expect(c.step).toBe(0);
    expect(minutesUntil(c)).toBe(5.5);
  });

  it("Good → bước kế (10 phút), Good lần nữa → tốt nghiệp 1 ngày", () => {
    const c1 = schedule(newCard(NOW), 3, NOW, noFuzz);
    expect(c1.state).toBe("LEARNING");
    expect(c1.step).toBe(1);
    expect(minutesUntil(c1)).toBe(10);
    const c2 = schedule(c1, 3, NOW, noFuzz);
    expect(c2.state).toBe("REVIEW");
    expect(c2.intervalDays).toBe(1);
    expect(daysUntil(c2)).toBe(1);
  });

  it("Easy → tốt nghiệp ngay 4 ngày, ease +0.15", () => {
    const c = schedule(newCard(NOW), 4, NOW, noFuzz);
    expect(c.state).toBe("REVIEW");
    expect(c.intervalDays).toBe(4);
    expect(c.ease).toBeCloseTo(2.65);
  });

  it("Hard ở bước cuối → ×1.5 (15 phút)", () => {
    const c1 = schedule(newCard(NOW), 3, NOW, noFuzz);
    expect(minutesUntil(schedule(c1, 2, NOW, noFuzz))).toBe(15);
  });
});

describe("REVIEW", () => {
  it("Again → RELEARNING, lapses+1, ease −0.2, interval ×0.5, 10 phút", () => {
    const c = schedule(review(10), 1, NOW, noFuzz);
    expect(c.state).toBe("RELEARNING");
    expect(c.lapses).toBe(1);
    expect(c.ease).toBeCloseTo(2.3);
    expect(c.intervalDays).toBe(5);
    expect(minutesUntil(c)).toBe(10);
  });

  it("Again không cho ease dưới 1.3 và interval dưới 1", () => {
    const c = schedule(review(1, 1.35), 1, NOW, noFuzz);
    expect(c.ease).toBe(1.3);
    expect(c.intervalDays).toBe(1);
  });

  it("Hard → ×1.2, ease −0.15", () => {
    const c = schedule(review(10), 2, NOW, noFuzz);
    expect(c.intervalDays).toBe(12);
    expect(c.ease).toBeCloseTo(2.35);
  });

  it("Good → × ease", () => {
    expect(schedule(review(10), 3, NOW, noFuzz).intervalDays).toBe(25);
  });

  it("Easy → × ease × 1.3, ease +0.15", () => {
    const c = schedule(review(10), 4, NOW, noFuzz);
    expect(c.intervalDays).toBe(33);
    expect(c.ease).toBeCloseTo(2.65);
  });

  it("interval mới luôn ≥ interval cũ + 1", () => {
    expect(schedule(review(1, 1.3), 2, NOW, noFuzz).intervalDays).toBe(2);
    expect(schedule(review(2, 1.3), 3, NOW, noFuzz).intervalDays).toBe(4);
  });

  it("luôn có Khó < Nhớ < Dễ, kể cả với interval ngắn", () => {
    const c = review(1);
    const [h, g, e] = ([2, 3, 4] as const).map((gr) => schedule(c, gr, NOW, noFuzz).intervalDays);
    expect([h, g, e]).toEqual([2, 3, 4]);
  });

  it("tối đa 365 ngày", () => {
    expect(schedule(review(300), 4, NOW, noFuzz).intervalDays).toBe(365);
  });

  it("fuzz ±5% với interval ≥ 3", () => {
    const lo = schedule(review(100), 3, NOW, () => 0).intervalDays; // ×0.95
    const hi = schedule(review(100), 3, NOW, () => 0.999).intervalDays; // ×~1.05
    expect(lo).toBe(238);
    expect(hi).toBe(262);
  });
});

describe("RELEARNING", () => {
  const lapsed = () => schedule(review(10), 1, NOW, noFuzz);

  it("Good ở bước cuối → về REVIEW với interval đã giảm", () => {
    const c = schedule(lapsed(), 3, NOW, noFuzz);
    expect(c.state).toBe("REVIEW");
    expect(c.intervalDays).toBe(5);
    expect(daysUntil(c)).toBe(5);
  });

  it("Again → 10 phút, vẫn RELEARNING", () => {
    const c = schedule(lapsed(), 1, NOW, noFuzz);
    expect(c.state).toBe("RELEARNING");
    expect(minutesUntil(c)).toBe(10);
  });

  it("Easy → về REVIEW với interval lớn hơn", () => {
    const c = schedule(lapsed(), 4, NOW, noFuzz);
    expect(c.state).toBe("REVIEW");
    expect(c.intervalDays).toBe(8);
  });
});

describe("markKnown / applyPracticeResult", () => {
  it("Đã biết từ này → REVIEW 30 ngày", () => {
    const c = markKnown(newCard(NOW), NOW);
    expect(c.state).toBe("REVIEW");
    expect(c.intervalDays).toBe(30);
    expect(daysUntil(c)).toBe(30);
  });

  it("game không đụng thẻ NEW", () => {
    expect(applyPracticeResult(newCard(NOW), 3, NOW, { skipNew: true })).toBeNull();
  });

  it("thẻ REVIEW chưa đến hạn: đúng → giữ nguyên, sai → Again", () => {
    const notDue = { ...review(10), dueAt: new Date(NOW.getTime() + 5 * DAY) };
    expect(applyPracticeResult(notDue, 3, NOW)).toBeNull();
    expect(applyPracticeResult(notDue, 1, NOW)?.state).toBe("RELEARNING");
  });

  it("thẻ đã đến hạn → schedule bình thường", () => {
    expect(applyPracticeResult(review(10), 3, NOW, {}, noFuzz)?.intervalDays).toBe(25);
  });
});

describe("gradeFromResult", () => {
  it.each([
    [{ correct: false }, 1],
    [{ correct: true, usedHint: true }, 2],
    [{ correct: true, hadMistake: true }, 2],
    [{ correct: true, durationMs: 5000, fastEligible: true }, 3],
    [{ correct: true, durationMs: 2000, fastEligible: true }, 4],
    [{ correct: true, durationMs: 2000 }, 3],
  ] as const)("%o → %i", (r, g) => {
    expect(gradeFromResult(r)).toBe(g);
  });
});

describe("hiển thị", () => {
  it("formatInterval", () => {
    expect(formatInterval(NOW, new Date(NOW.getTime() + MIN))).toBe("1 phút");
    expect(formatInterval(NOW, new Date(NOW.getTime() + 3 * DAY))).toBe("3 ngày");
    expect(formatInterval(NOW, new Date(NOW.getTime() + 60 * DAY))).toBe("2 tháng");
  });

  it("previewIntervals cho thẻ mới", () => {
    expect(previewIntervals(newCard(NOW), NOW)).toEqual({
      1: "1 phút",
      2: "6 phút",
      3: "10 phút",
      4: "4 ngày",
    });
  });
});
