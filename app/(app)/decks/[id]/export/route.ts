import { auth } from "@/auth";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/csv";
import { normalizeSearch } from "@/lib/text";

// BOM để Excel nhận đúng UTF-8 (tiếng Việt có dấu).
const BOM = "\uFEFF";

/** Xuất bộ từ (bộ hệ thống hoặc bộ của chính người dùng) ra CSV, mở được bằng Excel. */
export async function GET(_req: Request, ctx: RouteContext<"/decks/[id]/export">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const { id } = await ctx.params;
  const deck = await db.deck.findFirst({
    where: { id, OR: [{ ownerId: null }, { ownerId: userId }] },
    include: { words: { orderBy: { order: "asc" } } },
  });
  if (!deck) return new Response("Not found", { status: 404 });

  const csv = toCsv([
    ["term", "meaningVi", "phonetic", "partOfSpeech", "example", "exampleVi"],
    ...deck.words.map((w) => [w.term, w.meaningVi, w.phonetic, w.partOfSpeech, w.example, w.exampleVi]),
  ]);
  const name =
    normalizeSearch(deck.title)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "bo-tu";

  return new Response(BOM + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
