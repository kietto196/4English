import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Proxy chỉ đọc JWT (không chạm DB) để chuyển hướng nhanh người chưa đăng nhập.
// Logic nằm ở callbacks.authorized trong auth.config.ts.
const { auth } = NextAuth(authConfig);

export default auth;

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|txt|xml|json)$).*)",
  ],
};
