// Âm báo đúng/sai rất nhẹ bằng Web Audio (không cần file âm thanh).
let ctx: AudioContext | null = null;

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain = 0.08) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur + 0.02);
}

export function playSfx(kind: "correct" | "wrong" | "done") {
  if (typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    if (kind === "correct") {
      tone(660, 0, 0.12, "sine");
      tone(990, 0.09, 0.18, "sine");
    } else if (kind === "wrong") {
      tone(220, 0, 0.22, "triangle", 0.1);
    } else {
      tone(523, 0, 0.12, "sine");
      tone(659, 0.1, 0.12, "sine");
      tone(784, 0.2, 0.25, "sine");
    }
  } catch {
    /* trình duyệt không hỗ trợ: bỏ qua */
  }
}
