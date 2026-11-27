"use client";

import { useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SpeakButton } from "@/components/speech/speak-button";
import { useSpeech } from "@/components/speech/speech-provider";
import { MemoryDot } from "@/components/deck/memory-dot";
import { MEMORY_LEVEL_LABELS, type MemoryLevel } from "@/lib/srs/level";
import { findTerm } from "@/lib/content/term-match";
import { vi } from "@/lib/i18n/vi";

export type WordDetail = {
  id: string;
  term: string;
  phonetic: string | null;
  partOfSpeech: string | null;
  meaningVi: string;
  meaningEn: string | null;
  example: string | null;
  exampleVi: string | null;
  synonyms: string[];
  audioUrl: string | null;
  level: MemoryLevel;
};

/** Tô đậm từ cần học trong câu ví dụ. */
function Highlight({ term, sentence }: { term: string; sentence: string }) {
  const m = findTerm(term, sentence);
  if (!m) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, m.index)}
      <strong className="text-primary font-semibold">{m.match}</strong>
      {sentence.slice(m.index + m.match.length)}
    </>
  );
}

export function WordDialog({
  word,
  onOpenChange,
}: {
  word: WordDetail | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { autoPlay, say } = useSpeech();

  useEffect(() => {
    if (word && autoPlay) void say(word.term, { audioUrl: word.audioUrl });
  }, [word, autoPlay, say]);

  return (
    <Dialog open={word !== null} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-lg">
        {word && (
          <>
            <DialogHeader className="text-left">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-3xl font-bold">{word.term}</DialogTitle>
                <SpeakButton text={word.term} audioUrl={word.audioUrl} />
              </div>
              <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {word.phonetic && <span>{word.phonetic}</span>}
                {word.partOfSpeech && <span>{vi.pos[word.partOfSpeech] ?? word.partOfSpeech}</span>}
                <span className="inline-flex items-center gap-1.5">
                  <MemoryDot level={word.level} /> {MEMORY_LEVEL_LABELS[word.level]}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <section>
                <h3 className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                  {vi.deck.meaning}
                </h3>
                <p className="text-lg font-medium">{word.meaningVi}</p>
                {word.meaningEn && <p className="text-muted-foreground text-sm">{word.meaningEn}</p>}
              </section>

              {word.example && (
                <section className="bg-muted/50 rounded-xl p-3">
                  <h3 className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                    {vi.deck.example}
                  </h3>
                  <div className="flex items-start gap-1">
                    <p className="flex-1">
                      <Highlight term={word.term} sentence={word.example} />
                    </p>
                    <SpeakButton
                      text={word.example}
                      label={vi.tts.playSentence}
                      size="sm"
                      className="-mt-1.5"
                    />
                  </div>
                  {word.exampleVi && <p className="text-muted-foreground mt-1 text-sm">{word.exampleVi}</p>}
                </section>
              )}

              {word.synonyms.length > 0 && (
                <section>
                  <h3 className="text-muted-foreground mb-1.5 text-xs font-medium tracking-wide uppercase">
                    {vi.deck.synonyms}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {word.synonyms.map((s) => (
                      <span
                        key={s}
                        className="bg-secondary text-secondary-foreground rounded-lg px-2 py-1 text-sm"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
