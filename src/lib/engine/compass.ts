import { SKILL_DIMENSIONS, type SkillDimension } from "@/content/schema";
import { normalizeLog, type LearningEvent } from "./events";
import type { LessonProgress } from "./progress";

/**
 * Übungskompass (D02). Shows what was demonstrated *in training* – never a measure of
 * parenting competence or of the relationship.
 *
 * Evidence = the FIRST choice of each lesson attempt, only for lessons with editorial
 * skill tags. One lesson counts at most once per dimension (repeating the same item is
 * not an independent context). XP, self assessment, completion and free answers do not
 * raise a level. Levels never drop through inactivity; due reviews are shown separately.
 *
 * Thresholds (v1, proposal D02, confirmed in ADR-0002):
 *   no_evidence  no attempt in this dimension
 *   first        ≥ 1 attempted lesson
 *   practicing   ≥ 1 lesson whose first choice was helpful
 *   repeated     ≥ 2 different lessons with a helpful first choice, ≥ 1 day apart
 */
export const COMPASS_RULES_VERSION = 1;
const DAY_MS = 86_400_000;

export type CompassLevel = "no_evidence" | "first" | "practicing" | "repeated";

export interface CompassLesson {
  id: number;
  skillTags: SkillDimension[];
  skillTagsDerived: boolean;
}

export interface CompassAxis {
  dimension: SkillDimension;
  level: CompassLevel;
  /** distinct lessons practised in this dimension */
  contexts: number;
  /** distinct lessons with a helpful first choice */
  helpfulContexts: number;
  reviewDue: boolean;
}

export function deriveCompass(
  events: readonly LearningEvent[],
  lessons: readonly CompassLesson[],
  progress?: Map<number, LessonProgress>,
): CompassAxis[] {
  const tagged = new Map(
    lessons.filter((l) => !l.skillTagsDerived).map((l) => [l.id, l.skillTags]),
  );

  // first choice per attempt (an attempt starts with lesson_started)
  const awaitingFirstChoice = new Set<number>();
  const attempted = new Set<number>();
  const helpfulAt = new Map<number, string>(); // lesson → earliest helpful first choice
  for (const e of normalizeLog(events)) {
    if (!tagged.has(e.lessonId)) continue;
    if (e.type === "lesson_started") awaitingFirstChoice.add(e.lessonId);
    if (e.type === "choice_submitted" && awaitingFirstChoice.has(e.lessonId)) {
      awaitingFirstChoice.delete(e.lessonId);
      attempted.add(e.lessonId);
      if (e.quality === "helpful" && !helpfulAt.has(e.lessonId)) helpfulAt.set(e.lessonId, e.at);
    }
  }

  return SKILL_DIMENSIONS.map((dimension) => {
    const inDim = [...tagged].filter(([, tags]) => tags.includes(dimension)).map(([id]) => id);
    const contexts = inDim.filter((id) => attempted.has(id)).length;
    const helpfulTimes = inDim
      .map((id) => helpfulAt.get(id))
      .filter((t): t is string => Boolean(t))
      .map((t) => Date.parse(t))
      .sort((a, b) => a - b);
    const spread = helpfulTimes.length >= 2 ? helpfulTimes.at(-1)! - helpfulTimes[0]! : 0;
    const level: CompassLevel =
      helpfulTimes.length >= 2 && spread >= DAY_MS
        ? "repeated"
        : helpfulTimes.length >= 1
          ? "practicing"
          : contexts >= 1
            ? "first"
            : "no_evidence";
    const reviewDue = progress
      ? inDim.some((id) => progress.get(id)?.status === "review_due")
      : false;
    return { dimension, level, contexts, helpfulContexts: helpfulTimes.length, reviewDue };
  });
}
