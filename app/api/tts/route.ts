import { z } from "zod";
import { auth } from "@/auth";
import { isCloudTtsEnabled } from "@/lib/env";

// Giọng AI tự nhiên (OpenAI). Chỉ bật khi có OPENAI_API_KEY.
// Phản hồi được cache dài hạn trên CDN: mỗi câu/từ chỉ tốn 1 lần gọi API cho mọi người dùng.

const query = z.object({
  text: z.string().trim().min(1).max(300),
  accent: z.enum(["en-US", "en-GB"]).catch("en-US"),
});

export async function GET(req: Request) {
  if (!isCloudTtsEnabled()) return new Response("TTS disabled", { status: 404 });
  const session = await auth();
  if (!session?.user) return new Response("Unauthorized", { status: 401 });

  const url = new URL(req.url);
  const parsed = query.safeParse({
    text: url.searchParams.get("text"),
    accent: url.searchParams.get("accent"),
  });
  if (!parsed.success) return new Response("Bad request", { status: 400 });
  const { text, accent } = parsed.data;

  const model = process.env.TTS_MODEL || "gpt-4o-mini-tts";
  const voice = process.env.TTS_VOICE || "nova";
  const body: Record<string, unknown> = { model, voice, input: text, response_format: "mp3" };
  if (model.startsWith("gpt-4o")) {
    body.instructions =
      accent === "en-GB"
        ? "Speak clearly and naturally with a standard British accent, at a calm pace suitable for English learners."
        : "Speak clearly and naturally with a standard American accent, at a calm pace suitable for English learners.";
  }

  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    console.error("TTS error", res.status, await res.text().catch(() => ""));
    return new Response("TTS failed", { status: 502 });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
