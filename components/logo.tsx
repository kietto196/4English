import Link from "next/link";
import { cn } from "@/lib/utils";
import { vi } from "@/lib/i18n/vi";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-sky-600 text-sm font-extrabold tracking-tight text-white shadow-[0_0_16px_rgba(45,212,191,0.45)]",
        className,
      )}
    >
      4E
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
