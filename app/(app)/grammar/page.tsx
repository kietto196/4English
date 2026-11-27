import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.pages.grammar };

export default function Page() {
  return <ComingSoon title={vi.pages.grammar} stage={6} />;
}
