"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logo } from "@/components/logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isActive, SIDEBAR_COOKIE, sidebarNav } from "@/lib/nav";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

export function AppSidebar({ dueCount, defaultCollapsed }: { dueCount: number; defaultCollapsed: boolean }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <aside
      className={cn(
        "bg-sidebar text-sidebar-foreground border-sidebar-border sticky top-0 hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-200 md:flex",
        collapsed ? "w-[72px]" : "w-60",
      )}
    >
      <div className={cn("flex h-16 items-center px-4", collapsed && "justify-center px-0")}>
        <Logo href="/dashboard" compact={collapsed} />
      </div>

      <nav aria-label={vi.nav.mainNav} className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {sidebarNav.map((item) => {
            const active = isActive(pathname, item.href);
            const badge = item.badgeKey === "due" && dueCount > 0 ? dueCount : null;
            const link = (
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "focus-visible:ring-sidebar-ring/50 relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                  collapsed && "justify-center px-0",
                )}
              >
                <item.icon className={cn("size-5 shrink-0", active && "text-sidebar-primary")} />
                {collapsed ? (
                  <span className="sr-only">{item.label}</span>
                ) : (
                  <span className="truncate">{item.label}</span>
                )}
                {badge !== null && (
                  <span
                    className={cn(
                      "bg-primary text-primary-foreground rounded-full px-1.5 text-xs leading-5 font-semibold tabular-nums",
                      collapsed
                        ? "absolute top-1 right-1 min-w-5 text-center text-[10px]"
                        : "ml-auto min-w-6 text-center",
                    )}
                  >
                    {badge > 999 ? "999+" : badge}
                  </span>
                )}
              </Link>
            );
            return (
              <li key={item.href}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                ) : (
                  link
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-sidebar-border border-t p-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? vi.nav.expand : vi.nav.collapse}
          className={cn(
            "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground focus-visible:ring-sidebar-ring/50 flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm outline-none focus-visible:ring-3",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
          {!collapsed && <span>{vi.nav.collapse}</span>}
        </button>
      </div>
    </aside>
  );
}
