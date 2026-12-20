import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { loadContent } from "@/content/load";
import { loadScience } from "@/content/science/load";
import { parseAiResponse } from "@/content/science/ai-contract";
import { cueBody, SafeText } from "@/components/science";
import type { LearningEvent, NewEvent } from "@/lib/engine/events";
import { deriveProgress } from "@/lib/engine/progress";
import { planSession } from "@/lib/engine/planner";
import { recentDifficultDimensions, reviewCardFor } from "@/lib/engine/variation";
import { deriveXp, totalXp } from "@/lib/engine/xp";

/* ------------------------------------------------------------ fixtures */

function tmpContent(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "science-"));
  cpSync("content", dir, { recursive: true });
  return dir;
}
const worldFile = (root: string, w: number) =>
  path.join(root, "science", "v1", `world-${String(w).padStart(2, "0")}.json`);
function editWorld(
  root: string,
  w: number,
  fn: (d: { lessons: Record<string, unknown>[] }) => void,
) {
  const f = worldFile(root, w);
  const d = JSON.parse(readFileSync(f, "utf8"));
  fn(d);
  writeFileSync(f, JSON.stringify(d));
}
const lessonsOf = (root: string) => loadContent(root).lessons;

describe("science layer: delivered content", () => {
  const { science, lessons } = loadContent();

  it("matches the S01–S09 delivery counts", () => {
    expect(science.byLesson.size).toBe(100);
    expect(science.sources).toHaveLength(23);
    expect(science.relations).toBe(209);
    expect(science.quick).toHaveLength(12);
    expect(science.quick.filter((q) => q.phase === "before")).toHaveLength(6);
    expect(science.scenes).toHaveLength(10);
    expect(science.aiTestCount).toBe(40);
    expect(science.findings.filter((f) => f.severity === "blocker")).toEqual([]);
  });

  it("references real v2 options: unhelpful left, helpful right", () => {
    for (const l of lessons) {
      const a = science.byLesson.get(l.id)!;
      expect(l.options.find((o) => o.id === a.perspective.unhelpfulOptionId)?.quality).toBe(
        "unhelpful",
      );
      expect(l.options.find((o) => o.id === a.perspective.helpfulOptionId)?.quality).toBe(
        "helpful",
      );
    }
  });

  it("keeps 47/48/50 simulation-only and never shows a C04 code without a link", () => {
    for (const id of [47, 48, 50])
      expect(science.byLesson.get(id)!.mission.simulationOnly).toBe(true);
    render(<SafeText>{"Bei Gefahr gilt C04; Sicherheitsfrage und C04-Hilfeweg üben."}</SafeText>);
    expect(screen.queryByText(/C04/)).toBeNull();
    expect(screen.getAllByRole("link", { name: /Hilfe und Notruf/ })).toHaveLength(2);
  });

  it("does not repeat „Wenn“ on the Wenn card", () => {
    expect(cueBody("Wenn eine Note erzählt wird")).toBe("eine Note erzählt wird");
    expect(cueBody("Beim nächsten Packen")).toBe("Beim nächsten Packen");
  });

  it("labels the source role and never claims proof", () => {
    const s = science.byLesson.get(62)!;
    expect(s.sources.length).toBeGreaterThan(0);
    for (const src of s.sources) {
      expect(src.limits.length).toBeGreaterThan(10);
      expect(src.url.startsWith("https://")).toBe(true);
    }
    const all = JSON.stringify([...science.byLesson.values()]);
    expect(all).not.toMatch(/wissenschaftlich bewiesen/i);
  });
});

describe("science layer: loader guards (S11)", () => {
  let root: string;
  beforeEach(() => {
    root = tmpContent();
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("rejects an unknown source id", () => {
    editWorld(root, 1, (d) => {
      (d.lessons[0]!.evidence as { source_id: string }[])[0]!.source_id = "E99";
    });
    expect(() => loadContent(root)).toThrow(/unknown source E99/);
  });

  it("rejects a perspective option that is missing or has the wrong quality", () => {
    editWorld(root, 1, (d) => {
      (d.lessons[0]!.perspective as Record<string, string>).helpful_option_id = "takeover";
    });
    expect(() => loadContent(root)).toThrow(/not the helpful option/);
  });

  it("rejects a duplicate lesson id", () => {
    editWorld(root, 1, (d) => {
      d.lessons.push({ ...d.lessons[0]! });
    });
    expect(() => loadContent(root)).toThrow(/duplicate add-on for lesson 1/);
  });

  it("rejects C04 lessons with real-life missions", () => {
    editWorld(root, 5, (d) => {
      const l = d.lessons.find((x) => x.lesson_id === 48)!;
      (l.mission as Record<string, unknown>).mode = "ordinary_or_simulation";
    });
    expect(() => loadContent(root)).toThrow(/simulation-only/);
  });

  it("drops a stale add-on (base_version changed) and keeps the lesson intact", () => {
    editWorld(root, 7, (d) => {
      d.lessons.find((x) => x.lesson_id === 62)!.base_version = 99;
    });
    const bundle = loadContent(root);
    expect(bundle.science.byLesson.has(62)).toBe(false);
    expect(bundle.lessons.find((l) => l.id === 62)?.options).toHaveLength(3);
    const stale = bundle.science.findings.find((f) => f.code === "science_stale");
    expect(stale?.severity).toBe("blocker");
    expect(stale?.lessonIds).toEqual([62]);
  });

  it("works without the science layer at all", () => {
    rmSync(path.join(root, "science"), { recursive: true });
    const lessons = lessonsOf(root);
    const s = loadScience(root, lessons);
    expect(s.byLesson.size).toBe(0);
    expect(lessons).toHaveLength(100);
  });
});

/* ------------------------------------------------------------ engine */

const T0 = "2026-12-01T18:00:00.000Z";
let seq = 0;
const ev = (e: NewEvent, at = T0): LearningEvent =>
  ({ ...e, at, id: `s${String(++seq).padStart(4, "0")}` }) as LearningEvent;

describe("S07 review variation", () => {
  it("rotates recall 0/1/2 and the variant deterministically", () => {
    expect([0, 1, 2, 3, 4, 7].map((c) => reviewCardFor(c, 3, true))).toEqual([
      { kind: "recall", index: 0 },
      { kind: "recall", index: 1 },
      { kind: "recall", index: 2 },
      { kind: "variant" },
      { kind: "recall", index: 0 },
      { kind: "variant" },
    ]);
  });
  it("falls back to recall without a variant and to the variant without recall", () => {
    expect(reviewCardFor(3, 3, false)).toEqual({ kind: "recall", index: 0 });
    expect(reviewCardFor(1, 1, false)).toEqual({ kind: "recall", index: 0 });
    expect(reviewCardFor(0, 0, true)).toEqual({ kind: "variant" });
  });
  it("adds no new events: XP for a variant review equals a recall review", () => {
    const day = (n: number) => new Date(Date.parse(T0) + n * 86_400_000 + 60_000).toISOString();
    const log = [
      ev({ type: "lesson_started", lessonId: 62, version: 2 }),
      ev({ type: "choice_submitted", lessonId: 62, optionId: "x", quality: "helpful" }),
      ev({ type: "lesson_completed", lessonId: 62, version: 2 }),
      ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle: 0 }, day(1)),
      ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle: 1 }, day(5)),
      ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle: 2 }, day(13)),
      // cycle 3 is the variant card
      ev({ type: "review_graded", lessonId: 62, grade: "skipped", cycle: 3 }, day(28)),
    ];
    expect(deriveProgress(log, day(28)).get(62)!.review!.cycle).toBe(3); // skip: unchanged
    expect(totalXp(deriveXp(log, () => 7))).toBe(20 + 3 * 10);
  });
});

describe("S07 follow-up after a difficult first choice", () => {
  const lessons = Array.from({ length: 30 }, (_, i) => ({
    id: i + 1,
    world: Math.ceil((i + 1) / 10),
    critical: false,
    skillTags: [i + 1 === 25 || i + 1 === 4 ? ("listening" as const) : ("strengths" as const)],
  }));
  const tags = (id: number) => lessons.find((l) => l.id === id)?.skillTags;

  it("detects only the FIRST choice of the latest attempt", () => {
    const helpfulAfterRetry = [
      ev({ type: "lesson_started", lessonId: 4, version: 1 }),
      ev({ type: "choice_submitted", lessonId: 4, optionId: "a", quality: "unhelpful" }),
      ev({ type: "choice_submitted", lessonId: 4, optionId: "b", quality: "helpful" }),
    ];
    expect(recentDifficultDimensions(helpfulAfterRetry, tags)).toEqual({
      lessonId: 4,
      dimensions: ["listening"],
    });
    const goodFirst = [
      ev({ type: "lesson_started", lessonId: 4, version: 1 }),
      ev({ type: "choice_submitted", lessonId: 4, optionId: "b", quality: "helpful" }),
    ];
    expect(recentDifficultDimensions(goodFirst, tags)).toBeNull();
  });

  it("suggests another lesson of that dimension, never the same one", () => {
    const log = [
      ev({ type: "lesson_started", lessonId: 4, version: 1 }),
      ev({ type: "choice_submitted", lessonId: 4, optionId: "a", quality: "unhelpful" }),
      ev({ type: "lesson_completed", lessonId: 4, version: 1 }),
    ];
    const followUp = recentDifficultDimensions(log, tags);
    const progress = deriveProgress(log, T0);
    const free = planSession({ lessons, progress, now: T0, followUp });
    expect(free.reason).toBe("priority");
    expect(free.next).toBe(25);
    expect(free.followUp).toBe(25);
    const path = planSession({ lessons, progress, now: T0, followUp, startPath: [10, 11] });
    expect(path.next).toBe(10); // start path stays
    expect(path.alternatives[0]).toBe(25); // offered, not forced
    const none = planSession({ lessons, progress, now: T0 });
    expect(none.followUp).toBeNull();
  });
});

/* ------------------------------------------------------------ S08 contract */

describe("S08 AI response contract (no model attached)", () => {
  const ok = {
    kind: "feedback",
    quality: "partial",
    observed: "Du fragst nach.",
    intent_possible: null,
    impact_possible: "Könnte als Interesse ankommen.",
    next_step: "Warte die Antwort ab.",
    alternative: "Magst du erzählen?",
    source_ids: ["E04"],
    dimensions: [{ skill_tag: "listening", level: null, reason: "Nicht beobachtbar." }],
  };
  it("accepts a strict feedback object with allowlisted sources", () => {
    expect(parseAiResponse(ok, ["E04", "E21"])).toEqual(ok);
    expect(parseAiResponse(JSON.stringify(ok), ["E04"]).kind).toBe("feedback");
  });
  it("turns anything else into a fallback instead of fake feedback", () => {
    expect(parseAiResponse("{not json", [])).toEqual({ kind: "fallback", reason: "invalid_json" });
    expect(parseAiResponse({ ...ok, score: 97 }, ["E04"]).kind).toBe("fallback");
    expect(
      parseAiResponse({ ...ok, source_ids: ["E04", "E21", "E22"] }, ["E04", "E21", "E22"]).kind,
    ).toBe("fallback");
    expect(parseAiResponse({ ...ok, source_ids: ["E05"] }, ["E04"])).toEqual({
      kind: "fallback",
      reason: "invalid_source",
    });
    expect(parseAiResponse({ ...ok, quality: "excellent" }, ["E04"]).kind).toBe("fallback");
  });
  it("passes safety flags through", () => {
    expect(parseAiResponse({ kind: "safety", flag: "risk_to_child" }, [])).toEqual({
      kind: "safety",
      flag: "risk_to_child",
    });
  });
});
