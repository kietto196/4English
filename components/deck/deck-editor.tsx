"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CsvImportPanel } from "@/components/deck/csv-import-panel";
import { SpeakButton } from "@/components/speech/speak-button";
import { useSpeech } from "@/components/speech/speech-provider";
import { createDeck, deleteDeck, updateDeck } from "@/lib/actions/decks";
import { PARTS_OF_SPEECH } from "@/lib/content/schema";
import type { ImportRow } from "@/lib/csv-import";
import { lookupWord } from "@/lib/dictionary";
import { MAX_WORDS_PER_DECK } from "@/lib/validation/deck";
import { vi } from "@/lib/i18n/vi";
import { cn } from "@/lib/utils";

type Row = {
  key: string;
  id?: string;
  term: string;
  meaningVi: string;
  phonetic: string;
  partOfSpeech: string;
  meaningEn: string;
  example: string;
  exampleVi: string;
  audioUrl: string;
  status?: "loading" | "filled" | "notfound";
  open: boolean;
};

export type EditorInitial = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  words: Omit<Row, "key" | "status" | "open">[];
};

const EMOJIS = ["📘", "📚", "✈️", "🍜", "💼", "🎓", "🏠", "💬", "🎬", "⚽", "🌍", "💡"];

let seq = 0;
const nextKey = () => `r${++seq}`;
const blank = (): Row => ({
  key: nextKey(),
  term: "",
  meaningVi: "",
  phonetic: "",
  partOfSpeech: "",
  meaningEn: "",
  example: "",
  exampleVi: "",
  audioUrl: "",
  open: false,
});

const inputCls =
  "bg-background focus-visible:ring-ring/50 h-11 w-full min-w-0 rounded-xl border px-3 text-base outline-none focus-visible:ring-3 md:text-sm";

export function DeckEditor({ initial }: { initial?: EditorInitial }) {
  const router = useRouter();
  const { accent } = useSpeech();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<"manual" | "csv">("manual");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji || "📘");
  const [rows, setRows] = useState<Row[]>(() =>
    initial?.words.length
      ? initial.words.map((w) => ({ ...w, key: nextKey(), open: false }))
      : [blank(), blank(), blank()],
  );
  const [filling, setFilling] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const filled = rows.filter((r) => r.term.trim() && r.meaningVi.trim());

  function patch(key: string, p: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
  }

  function addRow(focus = true) {
    const row = blank();
    setRows((rs) => [...rs, row]);
    if (focus) {
      setTimeout(() => document.querySelector<HTMLInputElement>(`[data-term="${row.key}"]`)?.focus(), 30);
    }
  }

  /** Tra từ điển và điền các ô còn trống (không ghi đè dữ liệu người dùng đã nhập). */
  async function autofill(key: string, term: string): Promise<boolean> {
    const t = term.trim();
    if (!t) return false;
    patch(key, { status: "loading" });
    const res = await lookupWord(t, accent);
    setRows((rs) =>
      rs.map((r) => {
        if (r.key !== key || r.term.trim().toLowerCase() !== t.toLowerCase()) return r;
        if (!res) return { ...r, status: "notfound" };
        return {
          ...r,
          phonetic: r.phonetic || res.phonetic || "",
          partOfSpeech: r.partOfSpeech || res.partOfSpeech || "",
          audioUrl: r.audioUrl || res.audioUrl || "",
          status: "filled",
        };
      }),
    );
    return Boolean(res);
  }

  async function fillMissing() {
    const todo = rows.filter((r) => r.term.trim() && !r.phonetic);
    if (todo.length === 0) {
      toast.info(vi.editor.nothingToFill);
      return;
    }
    setFilling(true);
    let ok = 0;
    for (let i = 0; i < todo.length; i += 3) {
      const results = await Promise.all(todo.slice(i, i + 3).map((r) => autofill(r.key, r.term)));
      ok += results.filter(Boolean).length;
    }
    setFilling(false);
    toast.success(vi.editor.filled(ok));
  }

  function importRows(imported: ImportRow[]) {
    setRows((rs) => {
      // bỏ các dòng trống ở cuối trước khi thêm
      const kept = rs.filter((r) => r.term.trim() || r.meaningVi.trim());
      return [...kept, ...imported.map((r) => ({ ...blank(), ...r }))].slice(0, MAX_WORDS_PER_DECK);
    });
    setTab("manual");
    toast.success(vi.csv.added(imported.length));
  }

  function save() {
    if (!title.trim()) return toast.error(vi.editor.needTitle);
    if (filled.length === 0) return toast.error(vi.editor.needWords);
    const payload = {
      title,
      description,
      emoji,
      words: filled.map((r) => ({
        id: r.id,
        term: r.term,
        meaningVi: r.meaningVi,
        phonetic: r.phonetic,
        partOfSpeech: r.partOfSpeech,
        meaningEn: r.meaningEn,
        example: r.example,
        exampleVi: r.exampleVi,
        audioUrl: r.audioUrl,
      })),
    };
    startTransition(async () => {
      const res = initial ? await updateDeck(initial.id, payload) : await createDeck(payload);
      // createDeck chuyển trang khi thành công; chỉ chạy tới đây khi lỗi hoặc đang sửa.
      if (res && !res.ok) toast.error(res.error);
      else if (res?.ok) {
        toast.success(vi.editor.saved);
        router.push(`/decks/${res.id}`);
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="bg-card space-y-4 rounded-2xl border p-4 md:p-5">
        <div>
          <label htmlFor="deck-title" className="mb-1.5 block text-sm font-medium">
            {vi.editor.deckTitle}
          </label>
          <input
            id="deck-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={vi.editor.deckTitlePh}
            maxLength={80}
            className={cn(inputCls, "h-12 text-lg font-semibold")}
          />
        </div>
        <div>
          <label htmlFor="deck-desc" className="mb-1.5 block text-sm font-medium">
            {vi.editor.description}
          </label>
          <input
            id="deck-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={240}
            className={inputCls}
          />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{vi.editor.emoji}</legend>
          <div className="flex flex-wrap gap-1.5">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                aria-pressed={emoji === e}
                onClick={() => setEmoji(e)}
                className={cn(
                  "grid size-11 place-items-center rounded-xl border text-xl transition-colors",
                  emoji === e ? "border-primary bg-primary/10" : "hover:bg-muted",
                )}
              >
                {e}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <div role="tablist" aria-label={vi.editor.words} className="bg-muted flex gap-1 rounded-2xl p-1">
        {(
          [
            ["manual", vi.editor.tabManual],
            ["csv", vi.editor.tabCsv],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              "h-11 flex-1 rounded-xl text-sm font-semibold transition-colors",
              tab === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "csv" ? (
        <CsvImportPanel existingTerms={rows.map((r) => r.term)} onImport={importRows} />
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {vi.editor.words}{" "}
              <span className="text-muted-foreground font-normal">
                ({vi.editor.wordCount(filled.length)})
              </span>
            </h2>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl"
              onClick={fillMissing}
              disabled={filling}
            >
              {filling ? <Loader2 className="animate-spin" /> : <Wand2 />}{" "}
              {filling ? vi.editor.filling : vi.editor.fillMissing}
            </Button>
          </div>

          <ul className="space-y-3">
            {rows.map((r, i) => (
              <li key={r.key} className="bg-card rounded-2xl border p-3 md:p-4">
                <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                  <div>
                    <label htmlFor={`t-${r.key}`} className="sr-only">
                      {vi.editor.term} {i + 1}
                    </label>
                    <input
                      id={`t-${r.key}`}
                      data-term={r.key}
                      value={r.term}
                      onChange={(e) => patch(r.key, { term: e.target.value, status: undefined })}
                      onBlur={() =>
                        r.term.trim() && (!r.phonetic || !r.partOfSpeech) && void autofill(r.key, r.term)
                      }
                      placeholder={vi.editor.termPh}
                      maxLength={60}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={cn(inputCls, "font-semibold")}
                    />
                  </div>
                  <div>
                    <label htmlFor={`m-${r.key}`} className="sr-only">
                      {vi.editor.meaning} {i + 1}
                    </label>
                    <input
                      id={`m-${r.key}`}
                      value={r.meaningVi}
                      onChange={(e) => patch(r.key, { meaningVi: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && i === rows.length - 1 && r.meaningVi.trim()) {
                          e.preventDefault();
                          addRow();
                        }
                      }}
                      placeholder={vi.editor.meaningPh}
                      maxLength={120}
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-1">
                    {r.term.trim() && <SpeakButton text={r.term} audioUrl={r.audioUrl || null} size="sm" />}
                    <button
                      type="button"
                      onClick={() => patch(r.key, { open: !r.open })}
                      aria-expanded={r.open}
                      className="text-muted-foreground hover:bg-muted flex h-10 items-center gap-1 rounded-xl px-3 text-sm"
                    >
                      {r.open ? vi.editor.hideDetails : vi.editor.details}
                      <ChevronDown className={cn("size-4 transition-transform", r.open && "rotate-180")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                      aria-label={`${vi.editor.remove}: ${r.term || i + 1}`}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive grid size-10 place-items-center rounded-xl"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                {(r.status || r.phonetic) && (
                  <p
                    className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-2 text-xs"
                    aria-live="polite"
                  >
                    {r.status === "loading" && (
                      <span className="inline-flex items-center gap-1">
                        <Loader2 className="size-3 animate-spin" /> {vi.editor.lookingUp}
                      </span>
                    )}
                    {r.status === "filled" && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="size-3" /> {vi.editor.autoFilled}
                      </span>
                    )}
                    {r.status === "notfound" && <span>{vi.editor.notFound}</span>}
                    {r.phonetic && r.status !== "loading" && <span className="text-sm">{r.phonetic}</span>}
                    {r.partOfSpeech && r.status !== "loading" && (
                      <span>· {vi.pos[r.partOfSpeech] ?? r.partOfSpeech}</span>
                    )}
                  </p>
                )}

                {r.open && (
                  <div className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2">
                    <label className="text-sm">
                      <span className="text-muted-foreground mb-1 block text-xs">{vi.editor.phonetic}</span>
                      <input
                        value={r.phonetic}
                        onChange={(e) => patch(r.key, { phonetic: e.target.value })}
                        placeholder="/nɪˈɡəʊʃieɪt/"
                        className={inputCls}
                      />
                    </label>
                    <label className="text-sm">
                      <span className="text-muted-foreground mb-1 block text-xs">{vi.editor.pos}</span>
                      <select
                        value={r.partOfSpeech}
                        onChange={(e) => patch(r.key, { partOfSpeech: e.target.value })}
                        className={inputCls}
                      >
                        <option value="">{vi.editor.posNone}</option>
                        {PARTS_OF_SPEECH.map((p) => (
                          <option key={p} value={p}>
                            {vi.pos[p] ?? p}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm sm:col-span-2">
                      <span className="text-muted-foreground mb-1 block text-xs">{vi.editor.example}</span>
                      <input
                        value={r.example}
                        onChange={(e) => patch(r.key, { example: e.target.value })}
                        maxLength={300}
                        className={inputCls}
                      />
                    </label>
                    <label className="text-sm sm:col-span-2">
                      <span className="text-muted-foreground mb-1 block text-xs">{vi.editor.exampleVi}</span>
                      <input
                        value={r.exampleVi}
                        onChange={(e) => patch(r.key, { exampleVi: e.target.value })}
                        maxLength={300}
                        className={inputCls}
                      />
                    </label>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <Button
            type="button"
            variant="outline"
            className="h-12 w-full rounded-xl border-dashed text-base"
            onClick={() => addRow()}
            disabled={rows.length >= MAX_WORDS_PER_DECK}
          >
            <Plus /> {vi.editor.addRow}
          </Button>
          <p className="text-muted-foreground text-center text-xs">{vi.editor.emptyRowsIgnored}</p>
        </section>
      )}

      <div className="bg-background/90 supports-backdrop-filter:bg-background/75 sticky bottom-16 z-20 -mx-4 flex flex-wrap items-center gap-2 border-t px-4 py-3 backdrop-blur md:bottom-0 md:mx-0 md:rounded-2xl md:border">
        <Button
          type="button"
          className="h-12 flex-1 rounded-xl text-base font-semibold"
          onClick={save}
          disabled={pending}
        >
          {pending ? (
            <>
              <Loader2 className="animate-spin" /> {vi.editor.saving}
            </>
          ) : (
            vi.editor.save
          )}
        </Button>
        {initial && (
          <Button
            type="button"
            variant="destructive"
            className="h-12 rounded-xl px-4"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 /> {vi.editor.deleteDeck}
          </Button>
        )}
      </div>

      {initial && (
        <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <DialogContent className="rounded-2xl sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>{vi.editor.deleteTitle}</DialogTitle>
              <DialogDescription>{vi.editor.deleteBody(initial.title)}</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="h-11 rounded-xl"
                onClick={() => setConfirmDelete(false)}
                autoFocus
              >
                {vi.editor.cancel}
              </Button>
              <Button
                variant="destructive"
                className="h-11 rounded-xl"
                disabled={pending}
                onClick={() => startTransition(async () => void (await deleteDeck(initial.id)))}
              >
                {vi.editor.deleteConfirm}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
