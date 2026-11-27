"use client";

import { useTransition } from "react";
import { Pin, PinOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { togglePinPath } from "@/lib/actions/library";
import { vi } from "@/lib/i18n/vi";

export function PinPathButton({ pathId, pinned }: { pathId: string; pinned: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant={pinned ? "secondary" : "outline"}
      className="h-11 rounded-xl px-4"
      disabled={pending}
      aria-pressed={pinned}
      onClick={() =>
        startTransition(async () => {
          const res = await togglePinPath(pathId);
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
        })
      }
    >
      {pinned ? <PinOff /> : <Pin />} {pinned ? vi.paths.unpin : vi.paths.pin}
    </Button>
  );
}
