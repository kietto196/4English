// Hiển thị cho trang Lộ trình: nhóm (tab) và màu độ khó.
import type { PathGroup } from "@/lib/content/schema";

export const PATH_GROUP_ORDER: PathGroup[] = ["LEVEL", "THPT", "IELTS", "TOEIC", "WORK", "SCHOOL"];

export const PATH_GROUP_LABEL: Record<string, string> = {
  LEVEL: "Theo trình độ",
  THPT: "THPT",
  IELTS: "IELTS",
  TOEIC: "TOEIC",
  WORK: "Người đi làm & Chuyên ngành",
  SCHOOL: "THCS & Tiểu học",
};

export const PATH_GROUP_NOTE: Record<string, string | undefined> = {
  WORK: "Tiếng Anh cho công việc và từng ngành nghề",
  LEVEL: "Học theo khung trình độ CEFR từ A1 đến C1",
};

/** Màu thanh/chữ độ khó 1–5: xanh lá → vàng → cam → đỏ. */
export const DIFFICULTY_COLOR: Record<number, { bar: string; text: string }> = {
  1: { bar: "bg-gradient-to-r from-emerald-400 to-green-500", text: "text-emerald-500" },
  2: { bar: "bg-gradient-to-r from-lime-400 to-green-500", text: "text-lime-500" },
  3: { bar: "bg-gradient-to-r from-amber-300 to-amber-500", text: "text-amber-500" },
  4: { bar: "bg-gradient-to-r from-orange-400 to-orange-600", text: "text-orange-500" },
  5: { bar: "bg-gradient-to-r from-rose-500 to-red-600", text: "text-rose-500" },
};
