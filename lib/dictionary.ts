// Tra từ điển miễn phí (dictionaryapi.dev, không cần key) để tự điền phiên âm, loại từ và audio.

export type DictResult = { phonetic?: string; partOfSpeech?: string; audioUrl?: string };
type Accent = "en-US" | "en-GB";

const POS_MAP: Record<string, string> = {
  noun: "noun",
  verb: "verb",
  adjective: "adjective",
  adverb: "adverb",
  preposition: "preposition",
  conjunction: "conjunction",
  pronoun: "pronoun",
  interjection: "interjection",
  exclamation: "interjection",
  determiner: "determiner",
  article: "determiner",
  "phrasal verb": "phrasal verb",
};

/** Chuẩn hoá IPA thành dạng /…/ (từ điển đôi khi trả về [..] hoặc không có dấu). */
export function normalizePhonetic(raw: string | undefined | null): string | undefined {
  const t = (raw ?? "").trim();
  if (!t) return undefined;
  const inner = t
    .replace(/^[/[]+/, "")
    .replace(/[/\]]+$/, "")
    .trim();
  return inner ? `/${inner}/` : undefined;
}

type Entry = {
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: { partOfSpeech?: string }[];
};

/** Lấy phiên âm, loại từ, audio từ phản hồi của dictionaryapi.dev. Ưu tiên accent người dùng chọn. */
export function parseDictionaryResponse(data: unknown, accent: Accent = "en-US"): DictResult {
  if (!Array.isArray(data)) return {};
  const entries = data as Entry[];
  const tag = accent === "en-GB" ? "-uk" : "-us";
  const phonetics = entries.flatMap((e) => e.phonetics ?? []);

  const withAudio = phonetics.filter((p) => p.audio);
  const audioUrl = (withAudio.find((p) => p.audio!.includes(tag)) ?? withAudio[0])?.audio || undefined;

  // Phiên âm: ưu tiên mục có audio đúng accent, rồi mục có text bất kỳ.
  const textOf = (p?: { text?: string }) => normalizePhonetic(p?.text);
  const phonetic =
    textOf(withAudio.find((p) => p.audio!.includes(tag) && p.text)) ??
    textOf(phonetics.find((p) => p.text)) ??
    normalizePhonetic(entries.find((e) => e.phonetic)?.phonetic);

  const rawPos = entries.flatMap((e) => e.meanings ?? []).find((m) => m.partOfSpeech)?.partOfSpeech;
  const partOfSpeech = rawPos ? POS_MAP[rawPos.toLowerCase()] : undefined;

  return { phonetic, partOfSpeech, audioUrl };
}

const cache = new Map<string, Promise<DictResult | null>>();

/** Tra một từ (có cache). Trả null nếu không tìm thấy hoặc lỗi mạng. Chỉ gọi từ trình duyệt. */
export function lookupWord(term: string, accent: Accent): Promise<DictResult | null> {
  const word = term.trim().toLowerCase();
  if (!word || word.split(/\s+/).length > 3) return Promise.resolve(null);
  const key = `${word}|${accent}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const r = parseDictionaryResponse(await res.json(), accent);
      return r.phonetic || r.partOfSpeech || r.audioUrl ? r : null;
    } catch {
      return null;
    }
  })();
  cache.set(key, p);
  return p;
}
