"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, FileUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analyzeCsvImport, type ImportAnalysis, type ImportRow } from "@/lib/csv-import";
import { vi } from "@/lib/i18n/vi";

const PREVIEW_LIMIT = 8;

/** Nhập CSV hoặc dán từ Excel: xem trước, báo lỗi theo dòng, bỏ qua từ trùng. */
export function CsvImportPanel({
  existingTerms,
  onImport,
}: {
  existingTerms: string[];
  onImport: (rows: ImportRow[]) => void;
}) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<ImportAnalysis | null>(null);
  const [readError, setReadError] = useState(false);

  function analyze(value: string) {
    setResult(value.trim() ? analyzeCsvImport(value, existingTerms) : null);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReadError(false);
    try {
      const content = await file.text();
      setText(content);
      analyze(content);
    } catch {
      setReadError(true);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">{vi.csv.help}</p>

      <div className="flex flex-wrap items-center gap-2">
        <label className="bg-card hover:bg-muted focus-within:ring-ring/50 inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-medium focus-within:ring-3">
          <FileUp className="size-4" /> {vi.csv.chooseFile}
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            className="sr-only"
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {text && (
          <Button
            type="button"
            variant="ghost"
            className="h-11 rounded-xl"
            onClick={() => {
              setText("");
              setResult(null);
            }}
          >
            <Trash2 /> {vi.csv.clear}
          </Button>
        )}
      </div>
      {readError && <p className="text-destructive text-sm">{vi.csv.readError}</p>}

      <div>
        <label htmlFor="csv-text" className="mb-1.5 block text-sm font-medium">
          {vi.csv.pasteLabel}
        </label>
        <textarea
          id="csv-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={vi.csv.pastePh}
          rows={7}
          spellCheck={false}
          className="bg-card focus-visible:ring-ring/50 w-full rounded-xl border px-3 py-2.5 font-mono text-sm outline-none focus-visible:ring-3"
        />
      </div>

      <Button
        type="button"
        variant="secondary"
        className="h-11 rounded-xl px-5"
        onClick={() => analyze(text)}
        disabled={!text.trim()}
      >
        {vi.csv.analyze}
      </Button>

      {result && (
        <div className="bg-card space-y-3 rounded-2xl border p-4">
          <div className="flex flex-wrap gap-2 text-sm font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4" /> {vi.csv.validRows(result.rows.length)}
            </span>
            {result.duplicates.length > 0 && (
              <span className="bg-muted rounded-full px-3 py-1">
                {vi.csv.skippedDup(result.duplicates.length)}
              </span>
            )}
            {result.errors.length > 0 && (
              <span className="bg-destructive/10 text-destructive inline-flex items-center gap-1.5 rounded-full px-3 py-1">
                <AlertCircle className="size-4" /> {result.errors.length}
              </span>
            )}
          </div>

          {result.rows.length > 0 && (
            <ul className="divide-y rounded-xl border text-sm">
              {result.rows.slice(0, PREVIEW_LIMIT).map((r) => (
                <li key={r.term} className="flex flex-wrap gap-x-3 gap-y-0.5 px-3 py-2">
                  <span className="font-semibold">{r.term}</span>
                  {r.phonetic && <span className="text-muted-foreground">{r.phonetic}</span>}
                  <span>{r.meaningVi}</span>
                </li>
              ))}
              {result.rows.length > PREVIEW_LIMIT && (
                <li className="text-muted-foreground px-3 py-2">
                  {vi.csv.previewMore(result.rows.length - PREVIEW_LIMIT)}
                </li>
              )}
            </ul>
          )}

          {result.errors.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-semibold">{vi.csv.errorsTitle}</p>
              <ul className="text-destructive max-h-40 space-y-0.5 overflow-y-auto text-sm">
                {result.errors.map((e) => (
                  <li key={e.line + e.message}>
                    <b>{vi.csv.line(e.line)}:</b> {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Button
            type="button"
            className="h-12 w-full rounded-xl text-base font-semibold"
            disabled={result.rows.length === 0}
            onClick={() => {
              onImport(result.rows);
              setText("");
              setResult(null);
            }}
          >
            {result.rows.length ? vi.csv.importBtn(result.rows.length) : vi.csv.nothing}
          </Button>
        </div>
      )}
    </div>
  );
}
