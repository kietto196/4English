"use client";

import { useEffect, useState } from "react";
import { Check, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSpeech } from "@/components/speech/speech-provider";
import { getSavedVoiceName, loadVoices, pickVoice, rankVoices, setSavedVoiceName } from "@/lib/tts/speech";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

const RATES = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2];

/** Nút "🔊 90%" mở hộp chọn giọng đọc + tốc độ (lưu trên thiết bị này). */
export function VoiceSettingsButton({ className }: { className?: string }) {
  const { rate, setRate, accent, say } = useSpeech();
  const [open, setOpen] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    loadVoices().then((vs) => {
      setVoices(rankVoices(vs, accent).slice(0, 12));
      setSelected(getSavedVoiceName() ?? pickVoice(vs, accent)?.name ?? null);
    });
  }, [open, accent]);

  function choose(name: string) {
    setSelected(name);
    setSavedVoiceName(name);
    void say("Hello! Nice to meet you.");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-full bg-emerald-500/10 px-3.5 text-sm font-semibold text-emerald-700 tabular-nums transition-colors hover:bg-emerald-500/20 dark:text-emerald-300",
          className,
        )}
        aria-label={vi.voice.open}
      >
        <Volume2 className="size-4" /> {Math.round(rate * 100)}%
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{vi.voice.title}</DialogTitle>
            <DialogDescription>{vi.voice.description}</DialogDescription>
          </DialogHeader>

          <div>
            <p className="mb-2 text-sm font-medium">{vi.voice.speed}</p>
            <div className="flex flex-wrap gap-1.5">
              {RATES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRate(r);
                    void say("This is how fast I speak.", { rate: r / rate });
                  }}
                  className={cn(
                    "h-10 min-w-14 rounded-xl border px-2 text-sm font-medium tabular-nums transition-colors",
                    Math.abs(r - rate) < 0.01
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:bg-muted",
                  )}
                >
                  {Math.round(r * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">{vi.voice.voice}</p>
            {voices.length === 0 ? (
              <p className="text-muted-foreground text-sm">{vi.voice.noVoices}</p>
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {voices.map((v, i) => (
                  <li key={v.name}>
                    <button
                      type="button"
                      onClick={() => choose(v.name)}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                        selected === v.name ? "bg-accent text-accent-foreground" : "hover:bg-muted",
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{v.name}</span>
                        <span className="text-muted-foreground text-xs">
                          {v.lang}
                          {i === 0 && ` · ${vi.voice.recommended}`}
                        </span>
                      </span>
                      {selected === v.name && <Check className="text-primary size-4" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Button
            variant="outline"
            className="h-11 rounded-xl"
            onClick={() => say("Learning English every day is fun.")}
          >
            <Volume2 /> {vi.voice.test}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
