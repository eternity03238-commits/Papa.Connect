import type { LearningEvent, NewEvent } from "@/lib/engine/events";
import { addDays, deriveProgress, progressFor } from "@/lib/engine/progress";
import { deriveXp, totalXp, XP } from "@/lib/engine/xp";
import { planSession, priority } from "@/lib/engine/planner";

const T0 = "2026-12-01T18:00:00.000Z";
let seq = 0;
const ev = (e: NewEvent, at = T0, id?: string): LearningEvent =>
  ({ ...e, at, id: id ?? `e${String(++seq).padStart(4, "0")}` }) as LearningEvent;
const world = (id: number) => Math.ceil(id / 10);

function completeLesson(
  id: number,
  at = T0,
  opts: { free?: boolean; mission?: boolean } = {},
): LearningEvent[] {
  return [
    ev({ type: "lesson_started", lessonId: id, version: 1 }, at),
    ev({ type: "choice_submitted", lessonId: id, optionId: "helpful", quality: "helpful" }, at),
    ...(opts.free ? [ev({ type: "free_answer", lessonId: id, selfAssessment: "sure" }, at)] : []),
    ev({ type: "lesson_completed", lessonId: id, version: 1 }, at),
    ...(opts.mission ? [ev({ type: "mission_reflected", lessonId: id }, at)] : []),
  ];
}

describe("progress state machine", () => {
  it("moves unseen → in_progress → practiced", () => {
    expect(progressFor(deriveProgress([], T0), 62).status).toBe("unseen");
    const started = [ev({ type: "lesson_started", lessonId: 62, version: 1 })];
    expect(progressFor(deriveProgress(started, T0), 62).status).toBe("in_progress");
    const chosen = [
      ...started,
      ev({ type: "choice_submitted", lessonId: 62, optionId: "x", quality: "partial" }),
    ];
    expect(progressFor(deriveProgress(chosen, T0), 62).status).toBe("practiced");
  });

  it("schedules the first review after 1 day and surfaces it as review_due", () => {
    const log = completeLesson(62);
    const p = progressFor(deriveProgress(log, T0), 62);
    expect(p.status).toBe("practiced");
    expect(p.review?.dueAt).toBe(addDays(T0, 1));
    expect(progressFor(deriveProgress(log, addDays(T0, 1)), 62).status).toBe("review_due");
  });

  it("walks the 1/3/7/14/30 ladder on sure answers and resets to 1 on unsure", () => {
    let log = completeLesson(62, T0, { free: true });
    let at = addDays(T0, 1);
    const expected = [3, 7, 14, 30, 30];
    for (let cycle = 0; cycle < expected.length; cycle++) {
      log = [...log, ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle }, at)];
      const p = progressFor(deriveProgress(log, at), 62);
      expect(p.review?.dueAt).toBe(addDays(at, expected[cycle]!));
      at = p.review!.dueAt;
    }
    log = [...log, ev({ type: "review_graded", lessonId: 62, grade: "unsure", cycle: 5 }, at)];
    expect(progressFor(deriveProgress(log, at), 62).review?.dueAt).toBe(addDays(at, 1));
  });

  it("consolidates only after two delayed successes and a free answer", () => {
    const base = completeLesson(62);
    const r1 = ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle: 0 }, addDays(T0, 1));
    const r2 = ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle: 1 }, addDays(T0, 4));
    const check = addDays(T0, 5);
    expect(progressFor(deriveProgress([...base, r1, r2], check), 62).status).toBe("practiced");
    const withFree = [
      ...base,
      ev({ type: "free_answer", lessonId: 62, selfAssessment: "partly" }),
      r1,
      r2,
    ];
    expect(progressFor(deriveProgress(withFree, check), 62).status).toBe("consolidated");
    // a due review brings it back to review_due
    expect(progressFor(deriveProgress(withFree, addDays(T0, 11)), 62).status).toBe("review_due");
  });

  it("ignores reviews graded before due date and duplicate cycles", () => {
    const log = completeLesson(62);
    const early = ev(
      { type: "review_graded", lessonId: 62, grade: "sure", cycle: 0 },
      addDays(T0, 0.5),
    );
    expect(progressFor(deriveProgress([...log, early], addDays(T0, 0.5)), 62).review?.cycle).toBe(
      0,
    );
    const r = ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle: 0 }, addDays(T0, 1));
    const dup = ev(
      { type: "review_graded", lessonId: 62, grade: "sure", cycle: 0 },
      addDays(T0, 1.1),
    );
    expect(progressFor(deriveProgress([...log, r, dup], addDays(T0, 2)), 62).review?.stage).toBe(1);
  });

  it("keeps skipped lessons out of mastery and leaves skipped reviews unchanged", () => {
    const skipped = [
      ev({ type: "lesson_started", lessonId: 29, version: 1 }),
      ev({ type: "lesson_skipped", lessonId: 29 }),
    ];
    const p = progressFor(deriveProgress(skipped, T0), 29);
    expect(p.status).toBe("skipped");
    expect(p.review).toBeNull();
    const log = [
      ...completeLesson(62),
      ev({ type: "review_graded", lessonId: 62, grade: "skipped", cycle: 0 }, addDays(T0, 1)),
    ];
    expect(progressFor(deriveProgress(log, addDays(T0, 1)), 62).status).toBe("review_due");
  });
});

describe("xp", () => {
  it("awards lesson, free answer and mission once", () => {
    const log = completeLesson(62, T0, { free: true, mission: true });
    expect(totalXp(deriveXp(log, world))).toBe(XP.lesson + XP.freeAnswer + XP.mission);
    // replay the whole flow (double click, re-sync with new ids) – no extra XP
    const replay = completeLesson(62, addDays(T0, 0.1), { free: true, mission: true });
    expect(totalXp(deriveXp([...log, ...replay], world))).toBe(
      XP.lesson + XP.freeAnswer + XP.mission,
    );
  });

  it("deduplicates events with the same client id", () => {
    const e = ev({ type: "lesson_completed", lessonId: 1, version: 1 }, T0, "same-id");
    expect(totalXp(deriveXp([e, e, e], world))).toBe(XP.lesson);
  });

  it("awards +10 once per due review cycle", () => {
    const log = completeLesson(62);
    const r = ev({ type: "review_graded", lessonId: 62, grade: "sure", cycle: 0 }, addDays(T0, 1));
    const again = ev(
      { type: "review_graded", lessonId: 62, grade: "sure", cycle: 0 },
      addDays(T0, 1.01),
    );
    const early = ev(
      { type: "review_graded", lessonId: 62, grade: "sure", cycle: 1 },
      addDays(T0, 1.02),
    );
    expect(totalXp(deriveXp([...log, r, again, early], world))).toBe(XP.lesson + XP.review);
  });

  it("awards a world bonus after ten lessons, never negative", () => {
    const log = Array.from({ length: 10 }, (_, i) => completeLesson(i + 1)).flat();
    const xp = deriveXp(log, world);
    expect(xp.find((x) => x.type === "world")?.points).toBe(XP.world);
    expect(xp.every((x) => x.points > 0)).toBe(true);
  });
});

describe("planner", () => {
  const lessons = Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    world: world(i + 1),
    critical: [28, 29, 44, 48, 62, 78].includes(i + 1),
    skillTags: ["listening" as const],
  }));
  const startPath = [44, 12, 9, 21, 26, 1, 62];

  it("follows the start path and offers alternatives", () => {
    const plan = planSession({ lessons, progress: deriveProgress([], T0), now: T0, startPath });
    expect(plan.next).toBe(44);
    expect(plan.reason).toBe("start_path");
    expect(plan.alternatives.length).toBeGreaterThan(0);
  });

  it("returns at most three due reviews plus one new lesson", () => {
    const log = [1, 2, 3, 4, 5].flatMap((id) => completeLesson(id));
    const plan = planSession({
      lessons,
      progress: deriveProgress(log, addDays(T0, 2)),
      now: addDays(T0, 2),
      startPath,
    });
    expect(plan.reviews).toHaveLength(3);
    expect(plan.next).toBe(44);
  });

  it("ranks critical open lessons first after the start path, tie-break by id", () => {
    const plan = planSession({ lessons, progress: deriveProgress([], T0), now: T0 });
    expect(plan.next).toBe(28);
    expect(plan.alternatives).toEqual([29, 44]);
  });

  it("computes the documented weights", () => {
    const p = { ...progressFor(deriveProgress([], T0), 62), lastChoice: "unhelpful" as const };
    const score = priority(lessons[61]!, p, { now: T0, goals: ["listening"], recentWorlds: [1] });
    expect(score).toBe(4 + 0 + 1.5 + 1 + 0.5);
  });

  it("avoids a third lesson of the same world in a row", () => {
    const done = [28, 29, 44, 48, 62, 78].flatMap((id) => completeLesson(id));
    const plan = planSession({
      lessons,
      progress: deriveProgress(done, T0),
      now: T0,
      recentLessonIds: [2, 3],
    });
    expect(world(plan.next!)).not.toBe(1);
  });
});
