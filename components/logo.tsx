import Link from "next/link";
import { cn } from "@/lib/utils";
import { vi } from "@/lib/i18n/vi";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl text-lg font-bold shadow-sm",
        className,
      )}
    >
      W
    </span>
  );
}

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-lg font-bold tracking-tight">
      <LogoMark />
      {!compact && <span className="text-lg">{vi.app.name}</span>}
    </Link>
  );
}
