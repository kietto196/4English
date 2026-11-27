import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { countDueCards } from "@/lib/data/progress";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.nav.dashboard };

export default async function DashboardPage() {
  const user = await requireUser();
  const due = await countDueCards(user.id);
  const firstName = user.name?.trim().split(/\s+/).pop();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          {firstName ? vi.dashboard.greeting(firstName) : vi.dashboard.greetingFallback}
        </h1>
        <p className="text-muted-foreground mt-1">{vi.dashboard.subtitle}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button asChild size="lg" className="h-16 rounded-2xl text-base shadow-sm">
          <Link href="/review">
            <RotateCcw className="size-5" /> {vi.dashboard.reviewNow(due)}
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary" className="h-16 rounded-2xl text-base shadow-sm">
          <Link href="/decks">
            <GraduationCap className="size-5" /> {vi.dashboard.learnNew}
          </Link>
        </Button>
      </div>
    </div>
  );
}
