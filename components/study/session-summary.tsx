"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Clock, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpeakButton } from "@/components/speech/speak-button";
import { formatInterval } from "@/lib/srs";
import type { CardSnapshot, SessionWord } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";

async function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const confetti = (await import("canvas-confetti")).default;
  const opts = { spread: 75, startVelocity: 45, ticks: 200, zIndex: 60 };
  confetti({ ...opts, particleCount: 90, origin: { x: 0.2, y: 0.7 }, angle: 60 });
  confetti({ ...opts, particleCount: 90, origin: { x: 0.8, y: 0.7 }, angle: 120 });
}

export type SummaryAction = { label: string; href: string; primary?: boolean };

export function SessionSummary({
  title,
  wordCount,
  accuracy,
  seconds,
  hardWords,
  nextCards,
  actions,
}: {
  title: string;
  wordCount: number;
  accuracy: number;
  seconds: number;
  hardWords: SessionWord[];
  nextCards: Map<string, CardSnapshot>;
  actions: SummaryAction[];
}) {
  useEffect(() => {
    void celebrate();
  }, []);

  const now = new Date();
  const dues = [...nextCards.values()]
    .map((c) => new Date(c.dueAt).getTime())
    .filter((t) => t > now.getTime());
  const soonest = dues.length ? new Date(Math.min(...dues)) : null;

  return (
    <div className="animate-task-in flex flex-col items-center gap-6 py-6 text-center">
      <div className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-xl">
        <Trophy className="size-12" />
      </div>
      <div>
        <h1 className="text-3xl font-bold">{vi.session.summaryTitle}</h1>
        <p className="text-muted-foreground mt-1">{title}</p>
      </div>

      <div className="grid w-full grid-cols-3 gap-3">
        <Stat icon={<Target className="size-5" />} label={vi.session.accuracy} value={`${accuracy}%`} />
        <Stat icon={<Trophy className="size-5" />} label={vi.session.words} value={String(wordCount)} />
        <Stat
          icon={<Clock className="size-5" />}
          label={vi.session.time}
          value={vi.session.minutes(Math.floor(seconds / 60), seconds % 60)}
        />
      </div>

      {soonest && (
        <p className="text-muted-foreground text-sm">
          {vi.session.nextReview}:{" "}
          <span className="text-foreground font-medium">{formatInterval(now, soonest)}</span>
        </p>
      )}

      {hardWords.length > 0 && (
        <div className="w-full text-left">
          <h2 className="mb-2 font-semibold">{vi.session.hardWords}</h2>
          <ul className="bg-card divide-y rounded-2xl border">
            {hardWords.map((w) => (
              <li key={w.id} className="flex items-center gap-2 px-3 py-2">
                <SpeakButton text={w.term} audioUrl={w.audioUrl} size="sm" />
                <span className="font-semibold">{w.term}</span>
                <span className="text-muted-foreground truncate text-sm">{w.meaningVi}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex w-full flex-col gap-2 sm:flex-row">
        {actions.map((a) => (
          <Button
            key={a.href + a.label}
            asChild
            variant={a.primary ? "default" : "outline"}
            className="h-12 flex-1 rounded-xl text-base"
          >
            <Link href={a.href}>{a.label}</Link>
          </Button>
        ))}
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-card flex flex-col items-center gap-1 rounded-2xl border p-3">
      <span className="text-primary">{icon}</span>
      <span className="text-xl font-bold tabular-nums">{value}</span>
      <span className="text-muted-foreground text-xs">{label}</span>
    </div>
  );
}
