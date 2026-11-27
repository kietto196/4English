// Phát âm phía trình duyệt: Web Speech API (speechSynthesis), dự phòng bằng file audio
// từ dictionaryapi.dev khi trình duyệt không có giọng tiếng Anh (chỉ áp dụng cho từ đơn/cụm ngắn).

export type Accent = "en-US" | "en-GB";
export type SpeakOptions = { accent?: Accent; rate?: number; audioUrl?: string | null };

let cachedVoices: SpeechSynthesisVoice[] = [];

function hasSynth(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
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
    setTimeout(done, 800); // một số trình duyệt không bắn sự kiện
  });
}

/** Chọn giọng phù hợp nhất: đúng accent → giọng "chất lượng cao" → bất kỳ giọng tiếng Anh. */
export function pickVoice(voices: SpeechSynthesisVoice[], accent: Accent): SpeechSynthesisVoice | null {
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  const exact = voices.filter((v) => norm(v.lang) === accent.toLowerCase());
  const preferred = (list: SpeechSynthesisVoice[]) =>
    list.find((v) => /natural|neural|premium|enhanced|google|samantha|daniel/i.test(v.name)) ?? list[0];
  if (exact.length) return preferred(exact);
  const anyEn = voices.filter((v) => norm(v.lang).startsWith("en"));
  return anyEn.length ? preferred(anyEn) : null;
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
    return new Promise((resolve) => {
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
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
