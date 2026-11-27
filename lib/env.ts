import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z
    .string({ error: "Thiếu DATABASE_URL (chuỗi kết nối PostgreSQL)." })
    .min(1, "DATABASE_URL đang rỗng."),
  AUTH_SECRET: z
    .string({ error: "Thiếu AUTH_SECRET. Tạo bằng lệnh: npx auth secret" })
    .min(16, "AUTH_SECRET quá ngắn (tối thiểu 16 ký tự)."),
  AUTH_GOOGLE_ID: z.string().optional(),
  AUTH_GOOGLE_SECRET: z.string().optional(),
  AI_PROVIDER: z.enum(["openai", "anthropic"]).optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  AI_DAILY_LIMIT: z.coerce.number().int().positive().default(20),
  TTS_MODEL: z.string().optional(),
  TTS_VOICE: z.string().optional(),
});

export type ServerEnv = z.infer<typeof schema>;

/** Đọc và kiểm tra biến môi trường. Ném lỗi rõ ràng nếu thiếu biến bắt buộc. */
export function getServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  // Coi chuỗi rỗng như "không đặt" để .env có dòng `KEY=` vẫn hợp lệ.
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v !== ""));
  const result = schema.safeParse(cleaned);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  • ${i.path.join(".")}: ${i.message}`);
    throw new Error(
      `Cấu hình biến môi trường không hợp lệ:\n${lines.join("\n")}\nXem .env.example để biết các biến cần đặt.`,
    );
  }
  return result.data;
}

export function isGoogleAuthEnabled(): boolean {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

/** Giọng AI (OpenAI TTS) chỉ bật khi có OPENAI_API_KEY. */
export function isCloudTtsEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}
