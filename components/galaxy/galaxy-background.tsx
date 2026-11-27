import { cn } from "@/lib/utils";

// Nền thiên hà: tinh vân + 3 lớp sao (lấp lánh, xoay rất chậm) + sao băng.
// Toàn bộ là CSS thuần (không có JS phía client). Vị trí sao sinh bằng PRNG có seed
// nên server và client luôn giống nhau.

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_TINTS = ["255,255,255", "199,226,255", "255,244,214", "186,230,253"];

/** box-shadow cho `count` ngôi sao, rải trong hình vuông ±80vmax quanh tâm xoay. */
function starShadows(count: number, seed: number): string {
  const rand = mulberry32(seed);
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = (rand() * 160 - 80).toFixed(2);
    const y = (rand() * 160 - 80).toFixed(2);
    const tint = STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)];
    const alpha = (0.55 + rand() * 0.45).toFixed(2);
    parts.push(`${x}vmax ${y}vmax rgba(${tint},${alpha})`);
  }
  return parts.join(",");
}

const LAYERS = [
  { className: "star-layer star-sm", shadow: starShadows(260, 7) },
  { className: "star-layer star-md", shadow: starShadows(90, 42) },
  { className: "star-layer star-lg", shadow: starShadows(28, 1337) },
];

export function GalaxyBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("galaxy-bg pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div className="galaxy-nebula" />
      <div className="galaxy-milkyway" />
      <div className="galaxy-rotor">
        {LAYERS.map((l) => (
          <div key={l.className} className={l.className} style={{ boxShadow: l.shadow }} />
        ))}
      </div>
      <span className="shooting-star" style={{ top: "12%", left: "62%", animationDelay: "2s" }} />
      <span className="shooting-star" style={{ top: "34%", left: "88%", animationDelay: "7.5s" }} />
      <span className="shooting-star" style={{ top: "6%", left: "30%", animationDelay: "13s" }} />
    </div>
  );
}
