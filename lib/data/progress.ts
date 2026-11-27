import "server-only";
import { db } from "@/lib/db";

/** Số thẻ đến hạn ôn (đã học, chưa tạm ẩn, dueAt <= bây giờ). */
export async function countDueCards(userId: string, now = new Date()): Promise<number> {
  return db.cardProgress.count({
    where: { userId, suspended: false, state: { not: "NEW" }, dueAt: { lte: now } },
  });
}
