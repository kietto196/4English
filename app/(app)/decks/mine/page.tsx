import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.pages.myDecks };

export default function Page() {
  return <ComingSoon title={vi.pages.myDecks} stage={5} />;
}
