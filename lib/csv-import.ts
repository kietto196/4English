// Phân tích nội dung CSV / dán từ Excel thành các dòng từ vựng: xem trước, báo lỗi theo dòng, bỏ qua từ trùng.
import { parseCsv } from "@/lib/csv";
import { normalizePhonetic } from "@/lib/dictionary";

export type ImportRow = {
  term: string;
  meaningVi: string;
  phonetic: string;
  partOfSpeech: string;
  example: string;
  exampleVi: string;
};

export type ImportAnalysis = {
  rows: ImportRow[];
  errors: { line: number; message: string }[];
  duplicates: { line: number; term: string }[];
};

export const MAX_IMPORT_ROWS = 500;

const FIELD_ALIASES: Record<keyof ImportRow, string[]> = {
  term: ["term", "word", "english", "tu", "tuvung", "tutienganh"],
  meaningVi: ["meaningvi", "meaning", "vietnamese", "vi", "nghia", "nghiatiengviet"],
  phonetic: ["phonetic", "ipa", "phienam"],
  partOfSpeech: ["partofspeech", "pos", "type", "loaitu"],
  example: ["example", "sentence", "vidu", "cauvidu"],
  exampleVi: ["examplevi", "translation", "dichvidu", "dichcauvidu"],
};
const DEFAULT_ORDER: (keyof ImportRow)[] = [
  "term",
  "meaningVi",
  "phonetic",
  "partOfSpeech",
  "example",
  "exampleVi",
];

const POS_ABBR: Record<string, string> = {
  n: "noun",
  v: "verb",
  adj: "adjective",
  adv: "adverb",
  prep: "preposition",
  conj: "conjunction",
  pron: "pronoun",
  det: "determiner",
  interj: "interjection",
  phr: "phrase",
  "phr v": "phrasal verb",
  "phrasal v": "phrasal verb",
};
const POS_ALLOWED = new Set([
  "noun",
  "verb",
  "adjective",
  "adverb",
  "phrase",
  "phrasal verb",
  "preposition",
  "conjunction",
  "pronoun",
  "determiner",
  "interjection",
]);

const key = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

function normalizePos(raw: string): string {
  const t = raw.trim().toLowerCase().replace(/\.$/, "");
  if (!t) return "";
  if (POS_ALLOWED.has(t)) return t;
  return POS_ABBR[t] ?? "";
}

/** Xác định cột: có dòng tiêu đề (term, meaningVi…) thì theo tiêu đề; không thì theo thứ tự mặc định. */
function detectColumns(first: string[]): { map: (keyof ImportRow | null)[]; hasHeader: boolean } {
  const map = first.map((h) => {
    const k = key(h);
    return (
      (Object.keys(FIELD_ALIASES) as (keyof ImportRow)[]).find((f) => FIELD_ALIASES[f].includes(k)) ?? null
    );
  });
  if (map.includes("term")) return { map, hasHeader: true };
  return { map: DEFAULT_ORDER.slice(0, Math.max(first.length, 2)), hasHeader: false };
}

export function analyzeCsvImport(text: string, existingTerms: string[] = []): ImportAnalysis {
  const out: ImportAnalysis = { rows: [], errors: [], duplicates: [] };
  const table = parseCsv(text);
  if (table.length === 0) return out;

  const { map, hasHeader } = detectColumns(table[0]);
  if (hasHeader && !map.includes("meaningVi")) {
    out.errors.push({ line: 1, message: "Thiếu cột meaningVi (nghĩa tiếng Việt)." });
    return out;
  }
  const seen = new Set(existingTerms.map((t) => t.trim().toLowerCase()));

  for (let i = hasHeader ? 1 : 0; i < table.length; i++) {
    const line = i + 1;
    const cells = table[i];
    const r: ImportRow = {
      term: "",
      meaningVi: "",
      phonetic: "",
      partOfSpeech: "",
      example: "",
      exampleVi: "",
    };
    map.forEach((field, c) => {
      if (field) r[field] = (cells[c] ?? "").trim();
    });
    if (!r.term && !r.meaningVi) continue;

    const problems: string[] = [];
    if (!r.term) problems.push("thiếu từ tiếng Anh");
    else if (r.term.length > 60) problems.push("từ tiếng Anh dài quá 60 ký tự");
    if (!r.meaningVi) problems.push("thiếu nghĩa tiếng Việt");
    else if (r.meaningVi.length > 120) problems.push("nghĩa dài quá 120 ký tự");
    if (r.example.length > 300) problems.push("câu ví dụ dài quá 300 ký tự");
    if (problems.length) {
      out.errors.push({ line, message: problems.join("; ") });
      continue;
    }

    const k = r.term.toLowerCase();
    if (seen.has(k)) {
      out.duplicates.push({ line, term: r.term });
      continue;
    }
    seen.add(k);
    r.phonetic = normalizePhonetic(r.phonetic) ?? "";
    r.partOfSpeech = normalizePos(r.partOfSpeech);
    if (out.rows.length >= MAX_IMPORT_ROWS) {
      out.errors.push({ line, message: `Vượt quá ${MAX_IMPORT_ROWS} từ — các dòng sau bị bỏ qua.` });
      break;
    }
    out.rows.push(r);
  }
  return out;
}
