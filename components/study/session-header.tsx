"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VoiceSettingsButton } from "@/components/speech/voice-settings";
import { vi } from "@/lib/i18n/vi";

export function SessionHeader({
  progress,
  label,
  exitHref,
  confirmExit,
}: {
  progress: number;
  label?: string;
  exitHref: string;
  confirmExit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pct = Math.round(progress * 100);

  return (
    <header className="bg-background/90 supports-backdrop-filter:bg-background/75 sticky top-0 z-30 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-3xl items-center gap-3 px-4">
        {confirmExit ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={vi.session.exit}
            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-11 shrink-0 place-items-center rounded-full"
          >
            <X className="size-6" />
          </button>
        ) : (
          <Link
            href={exitHref}
            aria-label={vi.session.exit}
            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-11 shrink-0 place-items-center rounded-full"
          >
            <X className="size-6" />
          </Link>
        )}
        <div
          className="bg-muted h-3 flex-1 overflow-hidden rounded-full"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-[width] duration-500 ease-out"
            style={{ width: `${Math.max(pct, 3)}%` }}
          />
        </div>
        {label && (
          <span className="text-muted-foreground min-w-12 text-right text-sm whitespace-nowrap tabular-nums">
            {label}
          </span>
        )}
        <VoiceSettingsButton className="hidden sm:inline-flex" />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{vi.session.exitTitle}</DialogTitle>
            <DialogDescription>{vi.session.exitBody}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => setOpen(false)} autoFocus>
              {vi.session.exitCancel}
            </Button>
            <Button asChild variant="destructive" className="h-11 rounded-xl">
              <Link href={exitHref}>{vi.session.exitConfirm}</Link>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
