import Link from "next/link";
import { Flame, Search } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { UserMenu } from "@/components/layout/user-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { vi } from "@/lib/i18n/vi";
import type { CurrentUser } from "@/lib/auth/session";

export function Topbar({ user, streak }: { user: CurrentUser; streak: number }) {
  return (
    <header className="bg-background/90 supports-backdrop-filter:bg-background/75 sticky top-0 z-30 flex h-16 items-center gap-2 border-b px-4 backdrop-blur md:px-6">
      <Link href="/dashboard" className="md:hidden" aria-label={vi.nav.dashboard}>
        <LogoMark />
      </Link>

      <form action="/search" role="search" className="relative ml-1 max-w-md flex-1 md:ml-0">
        <label htmlFor="global-search" className="sr-only">
          {vi.topbar.searchLabel}
        </label>
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <input
          id="global-search"
          name="q"
          type="search"
          placeholder={vi.topbar.searchPlaceholder}
          autoComplete="off"
          className="bg-muted/60 focus-visible:ring-ring/50 focus-visible:bg-background placeholder:text-muted-foreground h-11 w-full rounded-xl border border-transparent pr-3 pl-9 text-base outline-none focus-visible:ring-3 md:h-10 md:text-sm"
        />
      </form>

      <div className="ml-auto flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="/stats"
              aria-label={vi.topbar.streak(streak)}
              className="hover:bg-muted flex h-11 items-center gap-1 rounded-xl px-3 font-semibold tabular-nums"
            >
              <Flame
                className={
                  streak > 0 ? "size-5 fill-orange-400 text-orange-500" : "text-muted-foreground size-5"
                }
              />
              {streak}
            </Link>
          </TooltipTrigger>
          <TooltipContent>{vi.topbar.streak(streak)}</TooltipContent>
        </Tooltip>
        <UserMenu name={user.name} email={user.email} image={user.image} />
      </div>
    </header>
  );
}
