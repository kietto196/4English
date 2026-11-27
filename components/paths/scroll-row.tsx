"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

/** Hàng thẻ cuộn ngang (vuốt trên mobile), có nút trái/phải và thanh tiến độ cuộn bên dưới. */
export function ScrollRow({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ ratio: 1, pos: 0, scrollable: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setState({
        ratio: el.scrollWidth ? el.clientWidth / el.scrollWidth : 1,
        pos: max > 0 ? el.scrollLeft / max : 0,
        scrollable: max > 4,
      });
    };
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update); // gọi `update` ngay lần đầu observe
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const scrollBy = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const thumb = Math.max(state.ratio * 100, 12);

  return (
    <div className="group/row relative">
      <div
        ref={ref}
        className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto scroll-smooth px-4 pb-1 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {state.scrollable && (
        <>
          <button
            type="button"
            aria-label={vi.paths.scrollLeft}
            onClick={() => scrollBy(-1)}
            className={cn(
              "bg-background/90 absolute top-[42%] -left-4 hidden size-10 -translate-y-1/2 place-items-center rounded-full border shadow-lg transition-opacity md:grid",
              state.pos < 0.02 ? "pointer-events-none opacity-0" : "opacity-0 group-hover/row:opacity-100",
            )}
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label={vi.paths.scrollRight}
            onClick={() => scrollBy(1)}
            className={cn(
              "bg-background/90 absolute top-[42%] -right-4 hidden size-10 -translate-y-1/2 place-items-center rounded-full border shadow-lg transition-opacity md:grid",
              state.pos > 0.98 ? "pointer-events-none opacity-0" : "opacity-0 group-hover/row:opacity-100",
            )}
          >
            <ChevronRight className="size-5" />
          </button>
          <div className="bg-muted mt-3 h-2 overflow-hidden rounded-full" aria-hidden>
            <div
              className="bg-primary h-full rounded-full transition-[margin] duration-150"
              style={{ width: `${thumb}%`, marginLeft: `${state.pos * (100 - thumb)}%` }}
            />
          </div>
        </>
      )}
    </div>
  );
}
