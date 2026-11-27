"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { isActive, mobileMenuNav, mobileNav, sidebarNav } from "@/lib/nav";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export function MobileNav({ dueCount }: { dueCount: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuActive = mobileMenuNav.some((i) => isActive(pathname, i.href));

  return (
    <>
      <nav
        aria-label={vi.nav.mobileNav}
        className="bg-background/95 supports-backdrop-filter:bg-background/80 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          {mobileNav.map((item) => {
            const active = item.opensMenu ? menuActive || open : isActive(pathname, item.href, sidebarNav);
            const badge = item.badgeKey === "due" && dueCount > 0 ? dueCount : null;
            const content = (
              <>
                <span className="relative">
                  <item.icon className="size-6" />
                  {badge !== null && (
                    <span className="bg-primary text-primary-foreground absolute -top-1.5 -right-3 min-w-5 rounded-full px-1 text-center text-[10px] leading-4 font-semibold tabular-nums">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </span>
                <span className="text-[11px] leading-none font-medium">{item.label}</span>
              </>
            );
            const cls = cn(
              "flex h-16 w-full flex-col items-center justify-center gap-1 outline-none focus-visible:bg-accent",
              active ? "text-primary" : "text-muted-foreground",
            );
            return (
              <li key={item.href}>
                {item.opensMenu ? (
                  <button type="button" className={cls} onClick={() => setOpen(true)} aria-haspopup="dialog">
                    {content}
                  </button>
                ) : (
                  <Link href={item.href} className={cls} aria-current={active ? "page" : undefined}>
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          <SheetHeader>
            <SheetTitle>{vi.nav.menuTitle}</SheetTitle>
          </SheetHeader>
          <ul className="grid grid-cols-3 gap-2 px-4">
            {mobileMenuNav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center text-sm font-medium",
                      active ? "border-primary/40 bg-accent text-accent-foreground" : "hover:bg-muted",
                    )}
                  >
                    <item.icon className={cn("size-6", active && "text-primary")} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}
