import Link from "next/link";
import { Construction } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { vi } from "@/lib/i18n/vi";

/** Trang tạm cho các tính năng chưa làm, để điều hướng không bị 404. */
export function ComingSoon({ title, stage }: { title: string; stage: number }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="bg-card flex flex-col items-center rounded-2xl border border-dashed px-6 py-16 text-center">
        <span className="bg-secondary text-primary mb-4 grid size-14 place-items-center rounded-2xl">
          <Construction className="size-7" />
        </span>
        <h2 className="text-lg font-semibold">{vi.comingSoon.title}</h2>
        <p className="text-muted-foreground mt-1 max-w-sm">{vi.comingSoon.body(stage)}</p>
        <Button asChild variant="outline" className="mt-6 h-11 rounded-xl px-5">
          <Link href="/dashboard">{vi.comingSoon.backHome}</Link>
        </Button>
      </div>
    </>
  );
}
