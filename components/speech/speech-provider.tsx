"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { speak, type Accent } from "@/lib/tts/speech";

type SpeechSettings = { accent: Accent; rate: number; autoPlay: boolean };

const SpeechContext = createContext<SpeechSettings>({ accent: "en-US", rate: 1, autoPlay: true });

/** Truyền cài đặt phát âm của người dùng (giọng, tốc độ, tự phát) xuống các component client. */
export function SpeechProvider({
  accent,
  rate,
  autoPlay,
  children,
}: {
  accent: string;
  rate: number;
  autoPlay: boolean;
  children: React.ReactNode;
}) {
  const value = useMemo<SpeechSettings>(
    () => ({ accent: accent === "en-GB" ? "en-GB" : "en-US", rate, autoPlay }),
    [accent, rate, autoPlay],
  );
  return <SpeechContext value={value}>{children}</SpeechContext>;
}

export function useSpeech() {
  const settings = useContext(SpeechContext);
  const say = useCallback(
    (text: string, opts?: { rate?: number; audioUrl?: string | null }) =>
      speak(text, {
        accent: settings.accent,
        rate: (opts?.rate ?? 1) * settings.rate,
        audioUrl: opts?.audioUrl,
      }),
    [settings],
  );
  return { ...settings, say };
}
