import { readFileSync } from "node:fs";
import { MARK_PATHS, SMALL_MARK_PATHS, WORDMARK_LETTERS } from "@/components/brand/Brand";

const file = (n: string) => readFileSync(`public/brand/${n}`, "utf8");

describe("brand assets stay in sync with A01 files", () => {
  it("mark", () => {
    const svg = file("logo-mark.svg");
    expect(svg).toContain(`d="${MARK_PATHS.arch}"`);
    expect(svg).toContain(`d="${MARK_PATHS.needle}"`);
  });
  it("small mark", () => {
    const svg = file("logo-mark-small.svg");
    expect(svg).toContain(`d="${SMALL_MARK_PATHS.arch}"`);
    expect(svg).toContain(`d="${SMALL_MARK_PATHS.needle}"`);
  });
  it("wordmark letters", () => {
    const svg = file("logo.svg");
    for (const [x, d] of WORDMARK_LETTERS) expect(svg).toContain(`translate(${x} 0)" d="${d}"`);
  });
  it("assets contain no fonts, images or scripts", () => {
    for (const n of ["logo.svg", "logo-mark.svg", "logo-mark-small.svg"]) {
      expect(file(n)).not.toMatch(/<(image|script|text|style|foreignObject)|font-family/);
    }
  });
});
