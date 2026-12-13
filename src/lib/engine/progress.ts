import { normalizeLog, type LearningEvent, type OptionQuality } from "./events";

/** Product start values, not clinically validated thresholds (PRODUCT.md §4). */
export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;
const DAY_MS = 86_400_000;

export type LessonStatus =
  "unseen" | "in_progress" | "practiced" | "review_due" | "consolidated" | "skipped";

export interface LessonProgress {
  lessonId: number;
  status: LessonStatus;
  version: number | null;
  completedAt: string | null;
  lastChoice: OptionQuality | null;
  freeAnswerDone: boolean;
  missionAccepted: boolean;
  missionReflected: boolean;
  review: {
    stage: number; // index into REVIEW_INTERVAL_DAYS
    cycle: number; // increments with every graded due review
    dueAt: string; // UTC
    successfulDelayed: number;
  } | null;
}

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * DAY_MS).toISOString();
}

function blank(lessonId: number): LessonProgress {
  return {
    lessonId,
    status: "unseen",
    version: null,
    completedAt: null,
    lastChoice: null,
    freeAnswerDone: false,
    missionAccepted: false,
    missionReflected: false,
    review: null,
  };
}

/**
 * Derive per-lesson progress from the event log at a point in time.
 *
 * unseen → in_progress (started) → practiced (decision + feedback) → review_due (due date reached)
 * → consolidated (≥ 2 successful delayed reviews AND a self-assessed free answer).
 * A due review always surfaces as review_due again, even for consolidated lessons.
 * `skipped` never implies mastery.
 */
export function deriveProgress(
  events: readonly LearningEvent[],
  now: string,
): Map<number, LessonProgress> {
  const map = new Map<number, LessonProgress>();
  const get = (id: number) => {
    let p = map.get(id);
    if (!p) map.set(id, (p = blank(id)));
    return p;
  };
  const skipped = new Set<number>();
  const practiced = new Set<number>();

  for (const e of normalizeLog(events)) {
    const p = get(e.lessonId);
    switch (e.type) {
      case "lesson_started":
        p.version = e.version;
        break;
      case "choice_submitted":
        p.lastChoice = e.quality;
        practiced.add(e.lessonId);
        break;
      case "free_answer":
        p.freeAnswerDone = true;
        break;
      case "mission_accepted":
        p.missionAccepted = true;
        break;
      case "mission_reflected":
        p.missionAccepted = true;
        p.missionReflected = true;
        break;
      case "lesson_skipped":
        skipped.add(e.lessonId);
        break;
      case "lesson_completed":
        skipped.delete(e.lessonId);
        practiced.add(e.lessonId);
        p.version = e.version;
        if (!p.completedAt) {
          p.completedAt = e.at;
          p.review = {
            stage: 0,
            cycle: 0,
            dueAt: addDays(e.at, REVIEW_INTERVAL_DAYS[0]),
            successfulDelayed: 0,
          };
        }
        break;
      case "review_graded": {
        const r = p.review;
        // Only a review of the *current* cycle that was actually due counts; replays are ignored.
        if (!r || e.cycle !== r.cycle || e.at < r.dueAt) break;
        if (e.grade === "skipped") break; // unchanged
        if (e.grade === "sure") {
          r.stage = Math.min(r.stage + 1, REVIEW_INTERVAL_DAYS.length - 1);
          r.successfulDelayed += 1;
        } else {
          r.stage = 0;
        }
        r.cycle += 1;
        r.dueAt = addDays(e.at, REVIEW_INTERVAL_DAYS[r.stage]!);
        break;
      }
      case "transfer_done":
        break;
    }
  }

  for (const p of map.values()) {
    if (p.review && p.review.dueAt <= now) p.status = "review_due";
    else if (p.review && p.review.successfulDelayed >= 2 && p.freeAnswerDone)
      p.status = "consolidated";
    else if (practiced.has(p.lessonId) && !skipped.has(p.lessonId)) p.status = "practiced";
    else if (skipped.has(p.lessonId)) p.status = "skipped";
    else p.status = "in_progress";
  }
  return map;
}

export function progressFor(map: Map<number, LessonProgress>, lessonId: number): LessonProgress {
  return map.get(lessonId) ?? blank(lessonId);
}
