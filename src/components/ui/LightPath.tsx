import s from "./lightpath.module.css";

export interface PathStep {
  id: number;
  title: string;
  done: boolean;
}

type Pt = { x: number; y: number };

/** Catmull-Rom → cubic Bézier, so the path flows through every node. */
function smoothPath(pts: Pt[]): string {
  if (!pts.length) return "";
  let d = `M${pts[0]!.x},${pts[0]!.y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x},${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Der Lichtpfad – the product's signature element. A path of light across the
 * 14-day start path: walked stretches glow, the next step carries the warm light.
 * Decorative SVG; the accessible equivalent is the ordered list below it.
 */
export function LightPath({
  steps,
  current,
  label,
}: {
  steps: PathStep[];
  current: number;
  label: string;
}) {
  const W = 640;
  const H = 120;
  const pad = 22;
  const pts = steps.map((_, i) => ({
    x: pad + (i * (W - 2 * pad)) / Math.max(steps.length - 1, 1),
    y: H / 2 + Math.sin(i * 0.85 + 0.4) * 30 + Math.sin(i * 0.31) * 8,
  }));
  const walked = Math.max(0, Math.min(current, steps.length - 1));
  const full = smoothPath(pts);
  const lit = smoothPath(pts.slice(0, walked + 1));

  return (
    <figure className={s.figure}>
      <svg
        className={s.svg}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
        focusable="false"
      >
        <defs>
          <filter id="lp-glow" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="lp-sun">
            <stop offset="0" stopColor="var(--glow)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={full} className={s.trail} />
        {walked > 0 && <path d={lit} className={s.lit} filter="url(#lp-glow)" pathLength={1} />}
        {pts.map((p, i) => {
          const state = steps[i]!.done ? "done" : i === walked ? "current" : "open";
          return (
            <g key={steps[i]!.id} className={s[state]} style={{ ["--i" as string]: i }}>
              {state === "current" && (
                <circle cx={p.x} cy={p.y} r={22} fill="url(#lp-sun)" className={s.halo} />
              )}
              <circle cx={p.x} cy={p.y} r={state === "current" ? 7 : 4.5} className={s.node} />
            </g>
          );
        })}
      </svg>
      <figcaption className="visually-hidden">
        {label}
        <ol>
          {steps.map((st, i) => (
            <li key={st.id}>
              Tag {i + 1}: {st.title},{" "}
              {st.done ? "erledigt" : i === walked ? "als Nächstes" : "offen"}
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}

export function LogoMark({ size = 28 }: { size?: number }) {
  // Interim mark until asset A01 is delivered (see public/brand/README.md).
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden focusable="false">
      <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      <path d="M8 31c6-7 26-7 32 0" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 7l5.5 17L24 41l-5.5-17z" fill="var(--primary)" />
      <path d="M24 7l5.5 17h-11z" fill="var(--accent)" />
      <circle cx="24" cy="24" r="2.6" fill="var(--background)" />
    </svg>
  );
}
