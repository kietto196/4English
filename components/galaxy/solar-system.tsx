import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

// Hệ mặt trời 3D bằng CSS: mặt phẳng quỹ đạo nghiêng, mỗi quỹ đạo xoay với tốc độ riêng,
// hành tinh được "xoay ngược" để luôn quay mặt về người xem. Xem .solar-* trong globals.css.

type Planet = {
  name: string;
  /** đường kính quỹ đạo, tỉ lệ theo kích thước hệ */
  orbit: number;
  /** đường kính hành tinh, tỉ lệ theo kích thước hệ */
  size: number;
  /** thời gian quay hết một vòng (giây) */
  period: number;
  /** vị trí xuất phát trên quỹ đạo (0–1) */
  phase: number;
  variant: string;
  ring?: boolean;
  moon?: boolean;
};

const PLANETS: Planet[] = [
  { name: "mercury", orbit: 0.26, size: 0.028, period: 9, phase: 0.1, variant: "planet-mercury" },
  { name: "venus", orbit: 0.37, size: 0.044, period: 14, phase: 0.55, variant: "planet-venus" },
  { name: "earth", orbit: 0.49, size: 0.048, period: 20, phase: 0.3, variant: "planet-earth", moon: true },
  { name: "mars", orbit: 0.61, size: 0.036, period: 28, phase: 0.8, variant: "planet-mars" },
  { name: "jupiter", orbit: 0.77, size: 0.088, period: 44, phase: 0.05, variant: "planet-jupiter" },
  { name: "saturn", orbit: 0.95, size: 0.072, period: 62, phase: 0.62, variant: "planet-saturn", ring: true },
];

export function SolarSystem({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("solar", className)}>
      <div className="solar-plane">
        <div className="solar-sun">
          <span className="solar-sun-glow" />
          <span className="solar-sun-core" />
        </div>

        {PLANETS.map((p) => {
          const style = {
            "--d": p.orbit,
            "--ps": p.size,
            "--t": `${p.period}s`,
            "--p": p.phase,
          } as CSSProperties;
          return (
            <div key={p.name} className="solar-orbit" style={style}>
              <div className="solar-anchor">
                <div className="solar-planet">
                  {p.ring && <span className="planet-ring planet-ring-back" />}
                  <span className={cn("planet-sphere", p.variant)} />
                  {p.ring && <span className="planet-ring planet-ring-front" />}
                  {p.moon && (
                    <span className="planet-moon-orbit">
                      <span className="planet-moon" />
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
