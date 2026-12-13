import { normalizeLog, type LearningEvent } from "./events";
import { addDays, REVIEW_INTERVAL_DAYS } from "./progress";

/** XP rules (PRODUCT.md §4). No negative XP, nothing for calls or the child's answers. */
export const XP = {
  lesson: 20,
  review: 10,
  freeAnswer: 15,
  mission: 30,
  roleplayVariant: 50,
  world: 100,
} as const;

export interface XpEvent {
  /** idempotency key: (event_type, source_id, cycle_id) – unique per user on the server */
  key: string;
  type: "lesson" | "review" | "free_answer" | "mission" | "world";
  sourceId: number;
  cycle: number;
  points: number;
  at: string;
}

/**
 * Derive awarded XP from the event log. Because XP is computed from a deduplicated
 * log and keyed by (type, source, cycle), repeated clicks or re-synced events can
 * never award twice. The server applies the same keys as a UNIQUE constraint.
 */
export function deriveXp(
  events: readonly LearningEvent[],
  lessonWorld: (lessonId: number) => number,
): XpEvent[] {
  const awarded = new Map<string, XpEvent>();
  const award = (
    type: XpEvent["type"],
    sourceId: number,
    cycle: number,
    points: number,
    at: string,
  ) => {
    const key = `${type}:${sourceId}:${cycle}`;
    if (!awarded.has(key)) awarded.set(key, { key, type, sourceId, cycle, points, at });
  };

  const completedByWorld = new Map<number, Set<number>>();
  const reviewState = new Map<number, { cycle: number; dueAt: string }>();
  const stage = new Map<number, number>();

  for (const e of normalizeLog(events)) {
    switch (e.type) {
      case "lesson_completed": {
        award("lesson", e.lessonId, 0, XP.lesson, e.at);
        if (!reviewState.has(e.lessonId)) {
          reviewState.set(e.lessonId, { cycle: 0, dueAt: addDays(e.at, REVIEW_INTERVAL_DAYS[0]) });
          stage.set(e.lessonId, 0);
        }
        const w = lessonWorld(e.lessonId);
        const set = completedByWorld.get(w) ?? new Set<number>();
        set.add(e.lessonId);
        completedByWorld.set(w, set);
        if (set.size === 10) award("world", w, 0, XP.world, e.at);
        break;
      }
      case "free_answer":
        award("free_answer", e.lessonId, 0, XP.freeAnswer, e.at);
        break;
      case "mission_reflected":
        award("mission", e.lessonId, 0, XP.mission, e.at);
        break;
      case "review_graded": {
        const r = reviewState.get(e.lessonId);
        if (!r || e.cycle !== r.cycle || e.at < r.dueAt || e.grade === "skipped") break;
        award("review", e.lessonId, e.cycle, XP.review, e.at);
        const s =
          e.grade === "sure"
            ? Math.min((stage.get(e.lessonId) ?? 0) + 1, REVIEW_INTERVAL_DAYS.length - 1)
            : 0;
        stage.set(e.lessonId, s);
        reviewState.set(e.lessonId, {
          cycle: r.cycle + 1,
          dueAt: addDays(e.at, REVIEW_INTERVAL_DAYS[s]!),
        });
        break;
      }
      default:
        break;
    }
  }
  return [...awarded.values()];
}

export function totalXp(xp: readonly XpEvent[]): number {
  return xp.reduce((sum, x) => sum + x.points, 0);
}
