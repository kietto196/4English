// Phát âm phía trình duyệt: Web Speech API (speechSynthesis), dự phòng bằng file audio
// từ dictionaryapi.dev khi trình duyệt không có giọng tiếng Anh (chỉ áp dụng cho từ đơn/cụm ngắn).

export type Accent = "en-US" | "en-GB";
export type SpeakOptions = { accent?: Accent; rate?: number; audioUrl?: string | null };

const VOICE_KEY = "4e.voice";
const RATE_KEY = "4e.rate";

let cachedVoices: SpeechSynthesisVoice[] = [];

function hasSynth(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!hasSynth()) return Promise.resolve([]);
  const now = window.speechSynthesis.getVoices();
  if (now.length) {
    cachedVoices = now;
    return Promise.resolve(now);
  }
  return new Promise((resolve) => {
    const done = () => {
      cachedVoices = window.speechSynthesis.getVoices();
      resolve(cachedVoices);
    };
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1000); // một số trình duyệt không bắn sự kiện
  });
}

// Giọng nữ, rõ, dễ nghe trên các nền tảng phổ biến (xếp theo độ ưu tiên).
const PREFERRED_FEMALE = [
  "aria", // Microsoft Aria (Edge, Natural)
  "jenny",
  "ava",
  "emma",
  "michelle",
  "google us english", // Chrome
  "samantha", // macOS / iOS
  "allison",
  "susan",
  "zoe",
  "nicky",
  "joanna",
  "salli",
  "kendra",
  "libby", // en-GB (Edge)
  "sonia",
  "google uk english female",
  "serena",
  "kate",
  "martha",
];
const MALE_HINTS =
  /\b(male|alex|fred|daniel|tom|aaron|guy|davis|andrew|brian|christopher|eric|roger|steffan|ralph|junior|albert|bruce|arthur|oliver|ryan|thomas|george|reed|rocko|grandpa)\b/i;

/** Điểm chất lượng của một giọng cho accent mong muốn (cao hơn = tốt hơn). */
export function scoreVoice(v: SpeechSynthesisVoice, accent: Accent): number {
  const lang = v.lang.replace("_", "-").toLowerCase();
  const name = v.name.toLowerCase();
  if (!lang.startsWith("en")) return -1;
  let s = 0;
  if (lang === accent.toLowerCase()) s += 100;
  const idx = PREFERRED_FEMALE.findIndex((n) => name.includes(n));
  if (idx >= 0) s += 60 - idx;
  if (/natural|neural|online|premium|enhanced/.test(name)) s += 40;
  if (/female/.test(name)) s += 20;
  if (MALE_HINTS.test(name) && !/female/.test(name)) s -= 80;
  if (/compact|eloquence|novelty|bad news|bells|bubbles|whisper|zarvox|trinoids|cellos|organ/.test(name))
    s -= 200;
  if (v.localService) s += 2;
  return s;
}

export function rankVoices(voices: SpeechSynthesisVoice[], accent: Accent): SpeechSynthesisVoice[] {
  return voices
    .map((v) => ({ v, s: scoreVoice(v, accent) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.v);
}

/** Giọng đã chọn trên thiết bị này (nếu còn), nếu không thì giọng tốt nhất. */
export function pickVoice(voices: SpeechSynthesisVoice[], accent: Accent): SpeechSynthesisVoice | null {
  const saved = getSavedVoiceName();
  if (saved) {
    const v = voices.find((x) => x.name === saved);
    if (v) return v;
  }
  return rankVoices(voices, accent)[0] ?? null;
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* chế độ riêng tư: bỏ qua */
  }
}

export const getSavedVoiceName = () => (typeof window === "undefined" ? null : safeGet(VOICE_KEY));
export const setSavedVoiceName = (name: string | null) => safeSet(VOICE_KEY, name);
export function getSavedRate(): number | null {
  if (typeof window === "undefined") return null;
  const v = Number(safeGet(RATE_KEY));
  return Number.isFinite(v) && v >= 0.5 && v <= 1.5 ? v : null;
}
export function setSavedRate(rate: number | null) {
  safeSet(RATE_KEY, rate === null ? null : String(rate));
  window.dispatchEvent(new Event("4e:rate"));
}
/** Đăng ký nghe thay đổi tốc độ đọc (dùng với useSyncExternalStore). */
export function subscribeRate(cb: () => void) {
  window.addEventListener("4e:rate", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("4e:rate", cb);
    window.removeEventListener("storage", cb);
  };
}

const audioCache = new Map<string, string | null>();

/** Tìm URL audio phát âm từ dictionaryapi.dev (miễn phí, không cần key). */
export async function fetchDictionaryAudio(word: string, accent: Accent): Promise<string | null> {
  const key = `${word.toLowerCase()}|${accent}`;
  if (audioCache.has(key)) return audioCache.get(key)!;
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { phonetics?: { audio?: string }[] }[];
    const urls = data
      .flatMap((e) => e.phonetics ?? [])
      .map((p) => p.audio)
      .filter((u): u is string => !!u);
    const tag = accent === "en-GB" ? "-uk" : "-us";
    const url = urls.find((u) => u.includes(tag)) ?? urls[0] ?? null;
    audioCache.set(key, url);
    return url;
  } catch {
    audioCache.set(key, null);
    return null;
  }
}

let currentAudio: HTMLAudioElement | null = null;

function playUrl(url: string, rate: number): Promise<boolean> {
  return new Promise((resolve) => {
    currentAudio?.pause();
    const audio = new Audio(url);
    audio.playbackRate = rate;
    currentAudio = audio;
    audio.onended = () => resolve(true);
    audio.onerror = () => resolve(false);
    audio.play().catch(() => resolve(false));
  });
}

/** Đọc một đoạn tiếng Anh. Trả về false nếu không phát được bằng cách nào. */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<boolean> {
  const accent = opts.accent ?? "en-US";
  const rate = Math.min(2, Math.max(0.5, opts.rate ?? 1));
  const trimmed = text.trim();
  if (!trimmed) return false;

  if (opts.audioUrl) {
    if (await playUrl(opts.audioUrl, rate)) return true;
  }

  const voices = cachedVoices.length ? cachedVoices : await loadVoices();
  const voice = pickVoice(voices, accent);
  if (hasSynth() && voice) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(trimmed);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = rate;
    u.pitch = 1;
    return new Promise((resolve) => {
      u.onend = () => resolve(true);
      u.onerror = (e) => resolve(e.error === "interrupted" || e.error === "canceled");
      window.speechSynthesis.speak(u);
    });
  }

  // Không có giọng tiếng Anh: thử file audio (chỉ hợp lý với từ/cụm ngắn).
  if (trimmed.split(/\s+/).length <= 3) {
    const url = await fetchDictionaryAudio(trimmed, accent);
    if (url) return playUrl(url, rate);
  }
  return false;
}

export function stopSpeaking() {
  if (hasSynth()) window.speechSynthesis.cancel();
  currentAudio?.pause();
}
