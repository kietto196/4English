import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { DeckEditor } from "@/components/deck/deck-editor";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.editor.titleEdit };

export default async function EditDeckPage({ params }: PageProps<"/decks/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser();
  // Chỉ chủ sở hữu mới sửa được; bộ hệ thống hoặc của người khác → 404.
  const deck = await db.deck.findFirst({
    where: { id, ownerId: user.id },
    include: { words: { orderBy: { order: "asc" } } },
  });
  if (!deck) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/decks/${deck.id}`}
        className="text-muted-foreground hover:text-foreground mb-2 -ml-1 inline-flex h-9 items-center gap-1 rounded-lg px-1 text-sm"
      >
        <ChevronLeft className="size-4" /> {vi.editor.back}
      </Link>
      <PageHeader title={vi.editor.titleEdit} description={vi.editor.subtitleEdit} />
      <DeckEditor
        initial={{
          id: deck.id,
          title: deck.title,
          description: deck.description ?? "",
          emoji: deck.emoji ?? "📘",
          words: deck.words.map((w) => ({
            id: w.id,
            term: w.term,
            meaningVi: w.meaningVi,
            phonetic: w.phonetic ?? "",
            partOfSpeech: w.partOfSpeech ?? "",
            meaningEn: w.meaningEn ?? "",
            example: w.example ?? "",
            exampleVi: w.exampleVi ?? "",
            audioUrl: w.audioUrl ?? "",
          })),
        }}
      />
    </div>
  );
}
