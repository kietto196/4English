import Link from "next/link";
import {
  Grid2x2,
  Headphones,
  Keyboard,
  Layers,
  ListChecks,
  Shuffle,
  TextCursorInput,
  type LucideIcon,
} from "lucide-react";
import type { PracticeMode } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

const MODES: { mode: PracticeMode; icon: LucideIcon; gradient: string; shadow: string }[] = [
  {
    mode: "flashcard",
    icon: Layers,
    gradient: "from-violet-500 to-indigo-600",
    shadow: "shadow-indigo-500/25",
  },
  { mode: "quiz", icon: ListChecks, gradient: "from-orange-400 to-rose-500", shadow: "shadow-orange-500/25" },
  { mode: "match", icon: Grid2x2, gradient: "from-sky-400 to-blue-600", shadow: "shadow-sky-500/25" },
  {
    mode: "typing",
    icon: Keyboard,
    gradient: "from-emerald-500 to-green-600",
    shadow: "shadow-emerald-500/25",
  },
  {
    mode: "dictation",
    icon: Headphones,
    gradient: "from-cyan-500 to-teal-600",
    shadow: "shadow-cyan-500/25",
  },
  {
    mode: "cloze",
    icon: TextCursorInput,
    gradient: "from-amber-400 to-orange-500",
    shadow: "shadow-amber-500/25",
  },
  { mode: "mixed", icon: Shuffle, gradient: "from-fuchsia-500 to-pink-500", shadow: "shadow-pink-500/30" },
];

/** Lưới thẻ dạng bài có màu, bấm để bắt đầu. */
export function ModeGrid({ href, disabled }: { href: (mode: PracticeMode) => string; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {MODES.map(({ mode, icon: Icon, gradient, shadow }) => {
        const m = vi.practice.modes[mode];
        const recommended = mode === "mixed";
        const card = (
          <>
            {/* vòng tròn trang trí */}
            <span aria-hidden className="absolute -top-8 -right-8 size-28 rounded-full bg-white/15" />
            <span aria-hidden className="absolute -bottom-10 -left-6 size-24 rounded-full bg-black/5" />
            {recommended && (
              <span className="absolute top-2.5 right-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-pink-600 shadow-sm">
                {vi.practice.recommended} ✨
              </span>
            )}
            <span className="relative grid size-14 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
              <Icon className="size-7" />
            </span>
            <span className="relative mt-3 text-lg leading-tight font-bold">{m.title}</span>
            <span className="relative mt-1 text-sm leading-snug text-white/85">{m.desc}</span>
          </>
        );
        const cls = cn(
          "group relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br p-4 text-center text-white shadow-lg transition-all duration-200",
          gradient,
          shadow,
          recommended && "ring-2 ring-pink-300/70 ring-offset-2 ring-offset-background pt-9 sm:pt-4",
          disabled
            ? "pointer-events-none opacity-45 grayscale-[30%]"
            : "hover:-translate-y-1 hover:shadow-xl focus-visible:-translate-y-1 active:scale-[0.97] outline-none focus-visible:ring-4 focus-visible:ring-white/60",
        );
        return disabled ? (
          <div key={mode} className={cls} aria-disabled>
            {card}
          </div>
        ) : (
          <Link key={mode} href={href(mode)} className={cls}>
            {card}
          </Link>
        );
      })}
    </div>
  );
}
