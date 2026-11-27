"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { toast } from "sonner";
import { useSpeech } from "@/components/speech/speech-provider";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

/** Nút 🔊 phát âm. Dùng `label` cho trình đọc màn hình. */
export function SpeakButton({
  text,
  audioUrl,
  label,
  className,
  size = "md",
}: {
  text: string;
  audioUrl?: string | null;
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const { say } = useSpeech();
  const [playing, setPlaying] = useState(false);

  async function onClick(e: React.MouseEvent) {
    e.stopPropagation();
    setPlaying(true);
    const ok = await say(text, { audioUrl });
    setPlaying(false);
    if (!ok) toast.error(vi.tts.unsupported);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? vi.tts.play(text)}
      className={cn(
        "text-muted-foreground hover:bg-accent hover:text-primary focus-visible:ring-ring/50 grid shrink-0 place-items-center rounded-full transition-colors outline-none focus-visible:ring-3",
        size === "sm" && "size-9",
        size === "md" && "size-11",
        size === "lg" && "size-14",
        playing && "text-primary",
        className,
      )}
    >
      <Volume2 className={cn(size === "lg" ? "size-7" : "size-5", playing && "animate-pulse")} />
    </button>
  );
}
