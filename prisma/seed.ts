// Nạp nội dung hệ thống từ content/ vào DB. Chạy: npx prisma db seed (hoặc npm run db:seed).
// Chạy lại nhiều lần an toàn (upsert theo slug).
import { loadContent } from "@/lib/content/load";
import { upsertPath, upsertSystemDeck } from "@/lib/content/sync";
import { createScriptClient } from "../scripts/db";

async function main() {
  const report = loadContent();
  for (const w of report.warnings) console.warn(`⚠️  ${w}`);
  if (report.errors.length) {
    for (const e of report.errors) console.error(`❌ ${e}`);
    console.error(`\nDừng seed: dữ liệu có ${report.errors.length} lỗi. Chạy npm run content:check để xem.`);
    process.exit(1);
  }

  const db = createScriptClient();
  try {
    for (const deck of report.decks) {
      const st = await upsertSystemDeck(db, deck);
      const changes = st.created + st.updated + st.deleted;
      console.log(
        `📚 ${deck.slug} (${deck.words.length} từ)` +
          (changes ? ` +${st.created} ~${st.updated} -${st.deleted}` : " — không đổi"),
      );
    }
    for (const path of report.paths) {
      await upsertPath(db, path);
      console.log(`🧭 ${path.slug} (${path.stages.length} chặng)`);
    }
    const words = report.decks.reduce((n, d) => n + d.words.length, 0);
    console.log(`\n✅ Đã nạp ${report.decks.length} bộ từ, ${words} từ, ${report.paths.length} lộ trình.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
