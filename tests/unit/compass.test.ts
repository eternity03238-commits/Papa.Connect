import type { LearningEvent, NewEvent } from "@/lib/engine/events";
import { deriveCompass, type CompassLesson } from "@/lib/engine/compass";
import { deriveProgress } from "@/lib/engine/progress";

const T0 = Date.parse("2026-12-01T18:00:00.000Z");
let n = 0;
const ev = (e: NewEvent, dayOffset = 0): LearningEvent =>
  ({
    ...e,
    at: new Date(T0 + dayOffset * 86_400_000 + ++n * 1000).toISOString(),
    id: `c${n}`,
  }) as LearningEvent;

const lessons: CompassLesson[] = [
  { id: 44, skillTags: ["emotional_safety", "conflict_patchwork"], skillTagsDerived: false },
  { id: 17, skillTags: ["listening", "emotional_safety"], skillTagsDerived: false },
  { id: 62, skillTags: ["learning_support", "emotional_safety"], skillTagsDerived: false },
  { id: 2, skillTags: ["development_autonomy"], skillTagsDerived: true },
];
const attempt = (
  id: number,
  quality: "helpful" | "partial" | "unhelpful",
  day = 0,
  extra: NewEvent[] = [],
) => [
  ev({ type: "lesson_started", lessonId: id, version: 1 }, day),
  ev({ type: "choice_submitted", lessonId: id, optionId: quality, quality }, day),
  ...extra.map((e) => ev(e, day)),
];
const axis = (events: LearningEvent[], d: string) =>
  deriveCompass(events, lessons).find((a) => a.dimension === d)!;

describe("Übungskompass", () => {
  it("starts with no evidence on all eight axes, never a zero score", () => {
    const c = deriveCompass([], lessons);
    expect(c).toHaveLength(8);
    expect(c.every((a) => a.level === "no_evidence")).toBe(true);
  });

  it("first attempt without a helpful first choice is 'first'", () => {
    expect(axis(attempt(44, "unhelpful"), "emotional_safety").level).toBe("first");
  });

  it("only the first choice of an attempt counts – retrying after feedback is not evidence", () => {
    const events = attempt(44, "unhelpful", 0, [
      { type: "choice_submitted", lessonId: 44, optionId: "helpful", quality: "helpful" },
    ]);
    expect(axis(events, "emotional_safety").level).toBe("first");
  });

  it("one helpful first choice is 'practicing'", () => {
    expect(axis(attempt(44, "helpful"), "emotional_safety").level).toBe("practicing");
  });

  it("repeating the same lesson is not a second context", () => {
    const events = [...attempt(44, "helpful", 0), ...attempt(44, "helpful", 3)];
    const a = axis(events, "emotional_safety");
    expect(a.helpfulContexts).toBe(1);
    expect(a.level).toBe("practicing");
  });

  it("two different lessons on the same day are not yet 'repeated'", () => {
    const events = [...attempt(44, "helpful", 0), ...attempt(17, "helpful", 0)];
    expect(axis(events, "emotional_safety").level).toBe("practicing");
  });

  it("two different lessons at least a day apart are 'repeated'", () => {
    const events = [...attempt(44, "helpful", 0), ...attempt(17, "helpful", 1.1)];
    expect(axis(events, "emotional_safety").level).toBe("repeated");
    expect(axis(events, "listening").level).toBe("practicing");
  });

  it("XP, self assessment, free answers and completion alone never raise a level", () => {
    const events = [
      ev({ type: "lesson_started", lessonId: 62, version: 1 }),
      ev({ type: "free_answer", lessonId: 62, selfAssessment: "sure" }),
      ev({ type: "lesson_completed", lessonId: 62, version: 1 }),
      ev({ type: "mission_reflected", lessonId: 62 }),
    ];
    expect(axis(events, "learning_support").level).toBe("no_evidence");
  });

  it("ignores lessons whose tags are only derived from the world", () => {
    expect(axis(attempt(2, "helpful"), "development_autonomy").level).toBe("no_evidence");
  });

  it("flags due reviews separately without lowering the level", () => {
    const events = [
      ...attempt(44, "helpful", 0),
      ev({ type: "lesson_completed", lessonId: 44, version: 1 }, 0),
    ];
    const later = new Date(T0 + 2 * 86_400_000).toISOString();
    const a = deriveCompass(events, lessons, deriveProgress(events, later)).find(
      (x) => x.dimension === "emotional_safety",
    )!;
    expect(a.reviewDue).toBe(true);
    expect(a.level).toBe("practicing");
  });
});
