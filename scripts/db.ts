// Prisma client cho script chạy bằng tsx (seed, import). Ứng dụng dùng lib/db.ts.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

export function createScriptClient() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.error("❌ Thiếu DATABASE_URL. Đặt biến này trong .env hoặc trước câu lệnh.");
    process.exit(1);
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}
