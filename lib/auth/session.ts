import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export type CurrentUser = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  timezone: string;
  accent: string;
  speechRate: number;
  autoPlayAudio: boolean;
  soundEffects: boolean;
  dailyNewWords: number;
  dailyReviewCap: number;
};

/** Người dùng hiện tại (đọc từ phiên + DB), hoặc null. Gọi nhiều lần trong 1 request chỉ truy vấn 1 lần. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return db.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      timezone: true,
      accent: true,
      speechRate: true,
      autoPlayAudio: true,
      soundEffects: true,
      dailyNewWords: true,
      dailyReviewCap: true,
    },
  });
});

/** Bắt buộc đăng nhập. Dùng trong mọi Server Component/Action đọc hoặc ghi tiến độ. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
