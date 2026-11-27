import type { NextAuthConfig } from "next-auth";

// Phần cấu hình nhẹ (không có Prisma/bcrypt) dùng chung cho proxy.ts và auth.ts.

export const PUBLIC_PATHS = ["/", "/login", "/register"];
const AUTH_PAGES = ["/login", "/register"];

export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    // Kiểm tra lạc quan ở proxy. Kiểm tra thật sự nằm ở lib/auth/session.ts (requireUser).
    authorized({ auth, request: { nextUrl } }) {
      const loggedIn = Boolean(auth?.user);
      const path = nextUrl.pathname;
      if (AUTH_PAGES.includes(path)) {
        return loggedIn ? Response.redirect(new URL("/dashboard", nextUrl)) : true;
      }
      if (PUBLIC_PATHS.includes(path)) return true;
      return loggedIn; // false → chuyển về /login?callbackUrl=...
    },
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
