"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  configureSpeech,
  getSavedRate,
  setSavedRate,
  speak,
  subscribeRate,
  type Accent,
} from "@/lib/tts/speech";

type SpeechSettings = {
  accent: Accent;
  rate: number;
  autoPlay: boolean;
  soundEffects: boolean;
  setRate: (rate: number) => void;
};

const SpeechContext = createContext<SpeechSettings>({
  accent: "en-US",
  rate: 1,
  autoPlay: true,
  soundEffects: true,
  setRate: () => {},
});

/**
 * Cài đặt phát âm cho các component client. Tốc độ đọc có thể chỉnh nhanh ngay trong app
 * (lưu trên thiết bị, ưu tiên hơn giá trị trong tài khoản).
 */
export function SpeechProvider({
  accent,
  rate,
  autoPlay,
  soundEffects = true,
  cloud = false,
  children,
}: {
  cloud?: boolean;
  accent: string;
  rate: number;
  autoPlay: boolean;
  soundEffects?: boolean;
  children: React.ReactNode;
}) {
  useEffect(() => configureSpeech({ cloud }), [cloud]);
  const localRate = useSyncExternalStore(subscribeRate, getSavedRate, () => null);
  const setRate = useCallback((r: number) => setSavedRate(r), []);

  const value = useMemo<SpeechSettings>(
    () => ({
      accent: accent === "en-GB" ? "en-GB" : "en-US",
      rate: localRate ?? rate,
      autoPlay,
      soundEffects,
      setRate,
    }),
    [accent, rate, localRate, autoPlay, soundEffects, setRate],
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
    [settings.accent, settings.rate],
  );
  return { ...settings, say };
}
