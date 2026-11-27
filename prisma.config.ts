import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma CLI (migrate, seed) dùng kết nối trực tiếp (unpooled) nếu có — Neon cung cấp
// DATABASE_URL_UNPOOLED. Ứng dụng lúc chạy dùng DATABASE_URL (pooled), xem lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
    // Chỉ cần khi chạy `prisma migrate dev` với `prisma dev` ở local (DB riêng để thử migration).
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL || undefined,
  },
});
