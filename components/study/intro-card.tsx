"use client";

import { useEffect } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpeakButton } from "@/components/speech/speak-button";
import { useSpeech } from "@/components/speech/speech-provider";
import { useHotkeys } from "@/components/study/use-hotkeys";
import { findTerm } from "@/lib/content/term-match";
import type { SessionWord } from "@/lib/practice/types";
import { vi } from "@/lib/i18n/vi";

function Highlight({ term, sentence }: { term: string; sentence: string }) {
  const m = findTerm(term, sentence);
  if (!m) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, m.index)}
      <strong className="text-primary">{m.match}</strong>
      {sentence.slice(m.index + m.match.length)}
    </>
  );
}

/** Bước "Làm quen" của phiên Học từ mới: thẻ đầy đủ, tự đọc phát âm. */
export function IntroCard({
  word,
  onNext,
  onKnown,
}: {
  word: SessionWord;
  onNext: () => void;
  onKnown: () => void;
}) {
  const { say, autoPlay } = useSpeech();

  useEffect(() => {
    if (autoPlay) void say(word.term, { audioUrl: word.audioUrl });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.id]);

  useHotkeys((e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onNext();
    } else if (e.key === " ") {
      e.preventDefault();
      void say(word.term, { audioUrl: word.audioUrl });
    }
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-card relative overflow-hidden rounded-3xl border p-6 shadow-lg sm:p-8">
        <span className="absolute top-4 left-4 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
          {vi.session.introBadge}
        </span>
        <div className="flex flex-col items-center gap-2 pt-6 text-center">
          <p className="text-4xl font-bold tracking-tight break-words sm:text-5xl">{word.term}</p>
          <div className="flex items-center gap-1">
            {word.phonetic && <span className="text-muted-foreground text-lg">{word.phonetic}</span>}
            <SpeakButton text={word.term} audioUrl={word.audioUrl} size="lg" />
          </div>
          {word.partOfSpeech && (
            <span className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-xs font-medium">
              {vi.pos[word.partOfSpeech] ?? word.partOfSpeech}
            </span>
          )}
          <p className="mt-2 text-2xl font-semibold">{word.meaningVi}</p>
          {word.meaningEn && <p className="text-muted-foreground text-sm">{word.meaningEn}</p>}
        </div>
        {word.example && (
          <div className="bg-muted/60 mt-6 rounded-2xl p-4">
            <div className="flex items-start gap-1">
              <p className="flex-1 text-base">
                <Highlight term={word.term} sentence={word.example} />
              </p>
              <SpeakButton text={word.example} label={vi.tts.playSentence} size="sm" className="-mt-1.5" />
            </div>
            {word.exampleVi && <p className="text-muted-foreground mt-1 text-sm">{word.exampleVi}</p>}
          </div>
        )}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <Button variant="outline" className="h-14 rounded-2xl px-4" onClick={onKnown}>
          <Check /> {vi.session.iKnowIt}
        </Button>
        <Button autoFocus className="h-14 rounded-2xl text-base font-semibold" onClick={onNext}>
          {vi.session.next} <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
