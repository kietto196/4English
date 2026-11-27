// Mức độ ghi nhớ hiển thị cho người dùng (AGENTS.md mục 5).

export type CardState = "NEW" | "LEARNING" | "REVIEW" | "RELEARNING";
export type MemoryLevel = 0 | 1 | 2 | 3 | 4 | 5;

export function memoryLevel(card: { state: string; intervalDays: number } | null | undefined): MemoryLevel {
  if (!card || card.state === "NEW") return 0;
  if (card.state === "LEARNING" || card.state === "RELEARNING") return 1;
  const d = card.intervalDays;
  if (d < 3) return 2;
  if (d < 7) return 3;
  if (d < 21) return 4;
  return 5;
}

export const MEMORY_LEVEL_LABELS: Record<MemoryLevel, string> = {
  0: "Chưa học",
  1: "Đang học",
  2: "Mới nhớ",
  3: "Nhớ tạm",
  4: "Nhớ khá",
  5: "Đã thuộc",
};

/** Màu chấm (class Tailwind) cho từng mức. */
export const MEMORY_LEVEL_DOT: Record<MemoryLevel, string> = {
  0: "bg-muted-foreground/30",
  1: "bg-rose-400",
  2: "bg-orange-400",
  3: "bg-amber-400",
  4: "bg-lime-500",
  5: "bg-emerald-500",
};

/** Ngưỡng "đã thuộc": thẻ REVIEW có interval ≥ 21 ngày. */
export const MASTERED_INTERVAL_DAYS = 21;
