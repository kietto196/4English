// Kiểu dữ liệu dùng chung giữa server (chuẩn bị phiên) và client (chơi phiên).
import type { CardState } from "@/lib/srs";

export const PRACTICE_MODES = [
  "flashcard",
  "quiz",
  "match",
  "typing",
  "dictation",
  "cloze",
  "mixed",
] as const;
export type PracticeMode = (typeof PRACTICE_MODES)[number];

export const STUDY_FILTERS = ["all", "new", "learning", "due", "hard", "starred", "mastered"] as const;
export type StudyFilter = (typeof STUDY_FILTERS)[number];

export const STUDY_ORDERS = ["random", "sequential", "due"] as const;
export type StudyOrder = (typeof STUDY_ORDERS)[number];

export const STUDY_COUNTS = [10, 20, 30, 50] as const;

/** Ngữ cảnh ghi kết quả: học mới, ôn đến hạn, luyện tự do, trò chơi. */
export type StudyContext = "learn" | "review" | "practice" | "game";

export type CardSnapshot = {
  state: CardState;
  step: number;
  ease: number;
  intervalDays: number;
  dueAt: string; // ISO
  reps: number;
  lapses: number;
};

export type SessionWord = {
  id: string;
  term: string;
  phonetic: string | null;
  partOfSpeech: string | null;
  meaningVi: string;
  meaningEn: string | null;
  example: string | null;
  exampleVi: string | null;
  audioUrl: string | null;
  card: CardSnapshot | null;
};

export type PoolWord = { id: string; term: string; meaningVi: string; partOfSpeech: string | null };
