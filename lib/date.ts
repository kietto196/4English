/** "YYYY-MM-DD" của thời điểm `date` theo múi giờ của người dùng (dùng cho DailyStat, streak). */
export function dayKey(date: Date, timeZone = "Asia/Ho_Chi_Minh"): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
}
