"use client";

import { useEffect, useEffectEvent } from "react";

/** Phím tắt toàn trang cho phiên học. Bỏ qua khi đang gõ trong ô nhập (trừ khi `allowInInput`). */
export function useHotkeys(handler: (e: KeyboardEvent) => void, opts: { allowInInput?: boolean } = {}) {
  const allowInInput = opts.allowInInput ?? false;
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if (typing && !allowInInput) return;
    // Enter/Space trên nút hoặc liên kết đang focus đã tự kích hoạt nó → không xử lý lần hai.
    if (t && (t.tagName === "BUTTON" || t.tagName === "A") && (e.key === "Enter" || e.key === " ")) return;
    handler(e);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
