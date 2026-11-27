// Thuật toán lặp lại ngắt quãng (biến thể SM-2 kiểu Anki) — AGENTS.md mục 5.
// Hàm thuần: không đụng DB, không đọc đồng hồ (nhận `now`), random có thể truyền vào để test.

export type CardState = "NEW" | "LEARNING" | "REVIEW" | "RELEARNING";
export type Grade = 1 | 2 | 3 | 4; // 1 Quên · 2 Khó · 3 Nhớ · 4 Dễ

export type SrsCard = {
  state: CardState;
  step: number;
  ease: number;
  intervalDays: number;
  dueAt: Date;
  reps: number;
  lapses: number;
  lastReviewedAt: Date | null;
};

const MINUTE = 60_000;
const DAY = 86_400_000;

export const LEARNING_STEPS_MIN = [1, 10];
export const RELEARNING_STEPS_MIN = [10];
export const GRADUATING_INTERVAL = 1;
export const EASY_INTERVAL = 4;
export const KNOWN_INTERVAL = 30; // "Đã biết từ này"
export const MIN_EASE = 1.3;
export const MAX_INTERVAL = 365;
export const DEFAULT_EASE = 2.5;

export function newCard(now: Date): SrsCard {
  return {
    state: "NEW",
    step: 0,
    ease: DEFAULT_EASE,
    intervalDays: 0,
    dueAt: now,
    reps: 0,
    lapses: 0,
    lastReviewedAt: null,
  };
}

const addMin = (now: Date, min: number) => new Date(now.getTime() + min * MINUTE);
const addDays = (now: Date, days: number) => new Date(now.getTime() + days * DAY);

/** Fuzz ±5% cho interval ≥ 3 ngày (tránh dồn thẻ cùng ngày), làm tròn ngày, giới hạn tối đa. */
function finalizeInterval(raw: number, minimum: number, random: () => number): number {
  let ivl = raw;
  if (ivl >= 3) ivl = ivl * (0.95 + random() * 0.1);
  ivl = Math.round(ivl);
  ivl = Math.max(ivl, minimum);
  return Math.min(ivl, MAX_INTERVAL);
}

/** Thời gian chờ của nút "Khó" trong các bước học: trung bình bước hiện tại và bước kế (bước cuối: ×1.5). */
function hardDelayMin(steps: number[], step: number): number {
  const cur = steps[Math.min(step, steps.length - 1)];
  const next = steps[step + 1];
  return next !== undefined ? (cur + next) / 2 : cur * 1.5;
}

export function schedule(
  card: SrsCard,
  grade: Grade,
  now: Date,
  random: () => number = Math.random,
): SrsCard {
  const base = { ...card, reps: card.reps + 1, lastReviewedAt: now };

  if (card.state === "NEW" || card.state === "LEARNING") {
    const steps = LEARNING_STEPS_MIN;
    const step = card.state === "NEW" ? 0 : card.step;
    switch (grade) {
      case 1:
        return { ...base, state: "LEARNING", step: 0, dueAt: addMin(now, steps[0]) };
      case 2:
        return { ...base, state: "LEARNING", step, dueAt: addMin(now, hardDelayMin(steps, step)) };
      case 3: {
        const next = step + 1;
        if (next >= steps.length) {
          return {
            ...base,
            state: "REVIEW",
            step: 0,
            intervalDays: GRADUATING_INTERVAL,
            dueAt: addDays(now, GRADUATING_INTERVAL),
          };
        }
        return { ...base, state: "LEARNING", step: next, dueAt: addMin(now, steps[next]) };
      }
      case 4:
        return {
          ...base,
          state: "REVIEW",
          step: 0,
          ease: card.ease + 0.15,
          intervalDays: EASY_INTERVAL,
          dueAt: addDays(now, EASY_INTERVAL),
        };
    }
  }

  if (card.state === "RELEARNING") {
    const steps = RELEARNING_STEPS_MIN;
    switch (grade) {
      case 1:
        return { ...base, step: 0, dueAt: addMin(now, steps[0]) };
      case 2:
        return { ...base, dueAt: addMin(now, hardDelayMin(steps, card.step)) };
      case 3: {
        const next = card.step + 1;
        if (next >= steps.length) {
          const ivl = Math.max(1, Math.round(card.intervalDays));
          return { ...base, state: "REVIEW", step: 0, intervalDays: ivl, dueAt: addDays(now, ivl) };
        }
        return { ...base, step: next, dueAt: addMin(now, steps[next]) };
      }
      case 4: {
        const ivl = finalizeInterval(card.intervalDays * 1.5, Math.round(card.intervalDays) + 1, random);
        return { ...base, state: "REVIEW", step: 0, intervalDays: ivl, dueAt: addDays(now, ivl) };
      }
    }
  }

  // REVIEW — khoảng cơ sở luôn tăng dần Khó < Nhớ < Dễ (và ≥ interval cũ + 1).
  const old = card.intervalDays;
  if (grade === 1) {
    const ivl = Math.max(1, Math.round(old * 0.5));
    return {
      ...base,
      state: "RELEARNING",
      step: 0,
      lapses: card.lapses + 1,
      ease: Math.max(MIN_EASE, card.ease - 0.2),
      intervalDays: ivl,
      dueAt: addMin(now, RELEARNING_STEPS_MIN[0]),
    };
  }
  const hardBase = Math.max(old + 1, Math.round(old * 1.2));
  const goodBase = Math.max(hardBase + 1, Math.round(old * card.ease));
  const easyBase = Math.max(goodBase + 1, Math.round(old * card.ease * 1.3));
  if (grade === 2) {
    const ivl = finalizeInterval(hardBase, old + 1, random);
    return {
      ...base,
      ease: Math.max(MIN_EASE, card.ease - 0.15),
      intervalDays: ivl,
      dueAt: addDays(now, ivl),
    };
  }
  if (grade === 3) {
    const ivl = finalizeInterval(goodBase, old + 1, random);
    return { ...base, intervalDays: ivl, dueAt: addDays(now, ivl) };
  }
  const ivl = finalizeInterval(easyBase, old + 1, random);
  return { ...base, ease: card.ease + 0.15, intervalDays: ivl, dueAt: addDays(now, ivl) };
}

/** "Đã biết từ này" trong phiên học: chuyển thẳng sang REVIEW với interval dài. */
export function markKnown(card: SrsCard, now: Date): SrsCard {
  return {
    ...card,
    state: "REVIEW",
    step: 0,
    intervalDays: KNOWN_INTERVAL,
    dueAt: addDays(now, KNOWN_INTERVAL),
    reps: card.reps + 1,
    lastReviewedAt: now,
  };
}

/**
 * Luyện tập tự do / trò chơi: không đẩy lịch của thẻ chưa đến hạn lên quá sớm.
 * - Thẻ NEW: game không đụng tới (`skipNew`); luyện tập thì coi như học (schedule).
 * - Thẻ đang học hoặc đã đến hạn: schedule bình thường.
 * - Thẻ REVIEW chưa đến hạn: đúng → giữ nguyên; sai → tính là quên (Again).
 * Trả về null khi không thay đổi.
 */
export function applyPracticeResult(
  card: SrsCard,
  grade: Grade,
  now: Date,
  opts: { skipNew?: boolean } = {},
  random: () => number = Math.random,
): SrsCard | null {
  if (card.state === "NEW" && opts.skipNew) return null;
  const due = card.dueAt.getTime() <= now.getTime();
  if (card.state !== "REVIEW" || due) return schedule(card, grade, now, random);
  if (grade === 1) return schedule(card, 1, now, random);
  return null;
}

/** Quy đổi kết quả các chế độ không phải flashcard sang grade (AGENTS.md mục 5). */
export function gradeFromResult(r: {
  correct: boolean;
  usedHint?: boolean;
  hadMistake?: boolean;
  durationMs?: number;
  fastEligible?: boolean; // chế độ gõ/nghe
}): Grade {
  if (!r.correct) return 1;
  if (r.usedHint || r.hadMistake) return 2;
  if (r.fastEligible && r.durationMs !== undefined && r.durationMs < 3000) return 4;
  return 3;
}

/** Khoảng thời gian tới lần ôn tiếp theo, dạng ngắn gọn tiếng Việt: "1 phút", "10 phút", "3 ngày", "2 tháng". */
export function formatInterval(from: Date, to: Date): string {
  const ms = Math.max(0, to.getTime() - from.getTime());
  const min = Math.round(ms / MINUTE);
  if (min < 60) return `${Math.max(1, min)} phút`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} giờ`;
  const days = Math.round(ms / DAY);
  if (days < 30) return `${days} ngày`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} tháng`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, "")} năm`;
}

/** Dự báo cho 4 nút đánh giá (không fuzz để hiển thị ổn định). */
export function previewIntervals(card: SrsCard, now: Date): Record<Grade, string> {
  const noFuzz = () => 0.5;
  return {
    1: formatInterval(now, schedule(card, 1, now, noFuzz).dueAt),
    2: formatInterval(now, schedule(card, 2, now, noFuzz).dueAt),
    3: formatInterval(now, schedule(card, 3, now, noFuzz).dueAt),
    4: formatInterval(now, schedule(card, 4, now, noFuzz).dueAt),
  };
}
