import {
  BookOpenText,
  ChartColumn,
  Dumbbell,
  FolderHeart,
  Gamepad2,
  GraduationCap,
  House,
  Library,
  NotebookPen,
  RotateCcw,
  Route,
  Settings,
  User,
  type LucideIcon,
} from "lucide-react";
import { vi } from "@/lib/i18n/vi";

export const SIDEBAR_COOKIE = "sidebar_collapsed";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badgeKey?: "due";
};

/** Thanh bên trái (máy tính). */
export const sidebarNav: NavItem[] = [
  { href: "/dashboard", label: vi.nav.dashboard, icon: House },
  { href: "/review", label: vi.nav.review, icon: RotateCcw, badgeKey: "due" },
  { href: "/practice", label: vi.nav.practice, icon: Dumbbell },
  { href: "/paths", label: vi.nav.paths, icon: Route },
  { href: "/decks", label: vi.nav.library, icon: Library },
  { href: "/decks/mine", label: vi.nav.myDecks, icon: FolderHeart },
  { href: "/grammar", label: vi.nav.grammar, icon: BookOpenText },
  { href: "/games", label: vi.nav.games, icon: Gamepad2 },
  { href: "/notebook", label: vi.nav.notebook, icon: NotebookPen },
  { href: "/stats", label: vi.nav.stats, icon: ChartColumn },
  { href: "/settings", label: vi.nav.settings, icon: Settings },
];

/** Thanh dưới đáy (điện thoại): 5 mục chính. "Tôi" mở menu chứa các mục còn lại. */
export const mobileNav: (NavItem & { opensMenu?: boolean })[] = [
  { href: "/dashboard", label: vi.nav.dashboard, icon: House },
  { href: "/review", label: vi.nav.review, icon: RotateCcw, badgeKey: "due" },
  { href: "/practice", label: vi.nav.learn, icon: GraduationCap },
  { href: "/grammar", label: vi.nav.grammar, icon: BookOpenText },
  { href: "#menu", label: vi.nav.me, icon: User, opensMenu: true },
];

const mobileMainHrefs = new Set(["/dashboard", "/review", "/practice", "/grammar"]);
export const mobileMenuNav: NavItem[] = sidebarNav.filter((i) => !mobileMainHrefs.has(i.href));

/** Mục đang active: khớp chính xác, hoặc là tiền tố — nhưng ưu tiên mục cụ thể hơn (vd. /decks/mine). */
export function isActive(pathname: string, href: string, all: { href: string }[] = sidebarNav): boolean {
  const matches = (h: string) => pathname === h || pathname.startsWith(h + "/");
  if (!matches(href)) return false;
  return !all.some((o) => o.href !== href && o.href.length > href.length && matches(o.href));
}
