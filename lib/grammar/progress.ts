// Tiến độ ở cấp chủ đề ngữ pháp — hàm thuần, có unit test.
// - Đạt ≥ 80% hai lượt liên tiếp → MASTERED, hẹn ôn sau 3 ngày.
// - Chủ đề MASTERED đến hạn: đạt ≥ 80% → lên bậc 3 → 7 → 21 → 60 ngày; 60–79% → giữ bậc, hẹn lại.
// - Chủ đề MASTERED mà làm dưới 60% → quay về LEARNING.

export type GrammarStatus = "NOT_STARTED" | "LEARNING" | "MASTERED";

export type TopicProgress = {
  status: GrammarStatus;
  bestScore: number;
  lastScore: number;
  passStreak: number;
  reviewStage: number;
  attempts: number;
  dueAt: Date | null;
  lastStudiedAt: Date | null;
};

export const PASS_SCORE = 80;
export const FAIL_SCORE = 60;
export const REVIEW_DAYS = [3, 7, 21, 60] as const;
export const SESSION_SIZE = 10;

const DAY = 86_400_000;
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

export function emptyProgress(): TopicProgress {
  return {
    status: "NOT_STARTED",
    bestScore: 0,
    lastScore: 0,
    passStreak: 0,
    reviewStage: 0,
    attempts: 0,
    dueAt: null,
    lastStudiedAt: null,
  };
}

export function scorePercent(correct: number, total: number): number {
  return total > 0 ? Math.round((correct / total) * 100) : 0;
}

export function isDue(p: Pick<TopicProgress, "status" | "dueAt">, now: Date): boolean {
  return p.status === "MASTERED" && p.dueAt !== null && p.dueAt.getTime() <= now.getTime();
}

/** Cập nhật tiến độ chủ đề sau một lượt làm bài (điểm %). */
export function applyTopicResult(prev: TopicProgress, score: number, now: Date): TopicProgress {
  const base: TopicProgress = {
    ...prev,
    attempts: prev.attempts + 1,
    lastScore: score,
    bestScore: Math.max(prev.bestScore, score),
    lastStudiedAt: now,
  };

  if (prev.status !== "MASTERED") {
    const passStreak = score >= PASS_SCORE ? prev.passStreak + 1 : 0;
    if (passStreak >= 2) {
      return { ...base, status: "MASTERED", passStreak, reviewStage: 0, dueAt: addDays(now, REVIEW_DAYS[0]) };
    }
    return { ...base, status: "LEARNING", passStreak, reviewStage: 0, dueAt: null };
  }

  // MASTERED
  if (score < FAIL_SCORE) {
    return { ...base, status: "LEARNING", passStreak: 0, reviewStage: 0, dueAt: null };
  }
  if (!isDue(prev, now)) return base; // luyện thêm khi chưa đến hạn: không đổi lịch
  if (score >= PASS_SCORE) {
    const stage = Math.min(prev.reviewStage + 1, REVIEW_DAYS.length - 1);
    return { ...base, reviewStage: stage, dueAt: addDays(now, REVIEW_DAYS[stage]) };
  }
  return { ...base, dueAt: addDays(now, REVIEW_DAYS[prev.reviewStage]) };
}
