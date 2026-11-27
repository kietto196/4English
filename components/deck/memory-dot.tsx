import { MEMORY_LEVEL_DOT, MEMORY_LEVEL_LABELS, type MemoryLevel } from "@/lib/srs/level";
import { cn } from "@/lib/utils";

export function MemoryDot({ level, className }: { level: MemoryLevel; className?: string }) {
  return (
    <span
      role="img"
      aria-label={MEMORY_LEVEL_LABELS[level]}
      title={MEMORY_LEVEL_LABELS[level]}
      className={cn("inline-block size-2.5 shrink-0 rounded-full", MEMORY_LEVEL_DOT[level], className)}
    />
  );
}
