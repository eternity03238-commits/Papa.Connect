/**
 * Brand assets A01 (ChatGPT, accepted 14.12.2026) as inline SVG so they follow
 * currentColor and the --accent token in light and dark. Paths are copied 1:1 from
 * public/brand/*.svg; tests/unit/brand.test.ts fails if they drift apart.
 */

export const MARK_PATHS = {
  arch: "M5 33Q24 17 43 33",
  needle: "M24 4 34 23 24 18 14 23Z",
} as const;

export const SMALL_MARK_PATHS = {
  arch: "M5 34Q24 17 43 34",
  needle: "M24 3 35 25 24 19 13 25Z",
} as const;

export const WORDMARK_LETTERS: readonly [number, string][] = [
  [0, "M0 16V0h6q5 0 5 5t-5 5H0"],
  [15, "M9 16V6H5a5 5 0 0 0 0 10h4"],
  [28, "M0 22V6h5a5 5 0 0 1 0 10H0"],
  [41, "M9 16V6H5a5 5 0 0 0 0 10h4"],
  [62, "M12 2Q7-2 2 3Q-2 8 2 13Q7 18 12 14"],
  [77, "M5 6a5 5 0 1 0 0 10a5 5 0 1 0 0-10"],
  [90, "M0 16V6M0 10Q4 3 9 8v8"],
  [103, "M0 16V6M0 10Q4 3 9 8v8"],
  [116, "M0 11h10Q10 5 5 6Q0 6 0 11t5 5h4"],
  [129, "M9 7Q5 4 2 8Q-1 12 2 15Q5 18 9 15"],
  [142, "M4 1v11q0 4 5 4M0 6h9"],
];

/** Compass-bridge mark. ≤ 32 px uses the simplified small variant (no accent dot). */
export function BrandMark({ size = 28, title }: { size?: number; title?: string }) {
  const small = size <= 32;
  const p = small ? SMALL_MARK_PATHS : MARK_PATHS;
  // small variant sits high in its square: crop the viewBox so it is optically centred
  const viewBox = small ? "0 0 48 42" : "0 0 48 48";
  return (
    <svg
      width={size}
      height={small ? (size * 42) / 48 : size}
      viewBox={viewBox}
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path d={p.arch} stroke="currentColor" strokeWidth={small ? 5 : 4} strokeLinecap="round" />
      <path d={p.needle} fill="currentColor" />
      {!small && <circle cx="24" cy="38" r="3" fill="var(--accent)" />}
    </svg>
  );
}

/** Mark + drawn wordmark, viewBox 200 × 48. */
export function BrandLogo({
  width = 140,
  title = "Papa Connect",
}: {
  width?: number;
  title?: string;
}) {
  return (
    <svg
      width={width}
      height={(width * 48) / 200}
      viewBox="0 0 200 48"
      fill="none"
      role="img"
      aria-label={title}
      focusable="false"
    >
      <path d={MARK_PATHS.arch} stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d={MARK_PATHS.needle} fill="currentColor" />
      <circle cx="24" cy="38" r="3" fill="var(--accent)" />
      <g
        transform="translate(57 14) scale(.93)"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {WORDMARK_LETTERS.map(([x, d]) => (
          <path key={x} transform={`translate(${x} 0)`} d={d} />
        ))}
      </g>
    </svg>
  );
}
