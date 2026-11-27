import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { DeckEditor } from "@/components/deck/deck-editor";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.editor.titleNew };

export default function NewDeckPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={vi.editor.titleNew} description={vi.editor.subtitleNew} />
      <DeckEditor />
    </div>
  );
}
