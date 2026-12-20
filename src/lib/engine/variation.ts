import type { SkillDimension } from "@/content/schema";
import { normalizeLog, type LearningEvent } from "./events";

/**
 * Science & Connection S07 – variation without new events or new scores.
 *
 * Review cards rotate deterministically through the existing recall items and the new
 * practice variant: `cycle % 4` → recall 0/1/2, slot 3 → practice variant. The cycle comes
 * from the existing review state, so a refresh never reshuffles and no sync change is needed.
 */
export type ReviewCard = { kind: "recall"; index: number } | { kind: "variant" };

export const REVIEW_ROTATION = 4;

export function reviewCardFor(cycle: number, recallCount: number, hasVariant: boolean): ReviewCard {
  const slot = Math.max(0, cycle) % REVIEW_ROTATION;
  if (slot === REVIEW_ROTATION - 1 && hasVariant) return { kind: "variant" };
  if (recallCount > 0) return { kind: "recall", index: slot % recallCount };
  return hasVariant ? { kind: "variant" } : { kind: "recall", index: 0 };
}

/**
 * Dimensions in which the most recent attempt started with an unhelpful FIRST choice
 * (same evidence rule as ADR-0002). Used only to *suggest* a different lesson of that
 * dimension next – never to repeat automatically and never as a score.
 */
export function recentDifficultDimensions(
  events: readonly LearningEvent[],
  tagsOf: (lessonId: number) => readonly SkillDimension[] | undefined,
): { lessonId: number; dimensions: SkillDimension[] } | null {
  let lastAttempt: { lessonId: number; first: string | null } | null = null;
  const open = new Map<number, boolean>();
  for (const e of normalizeLog(events)) {
    if (e.type === "lesson_started") {
      open.set(e.lessonId, true);
      lastAttempt = { lessonId: e.lessonId, first: null };
    } else if (e.type === "choice_submitted" && open.get(e.lessonId)) {
      open.set(e.lessonId, false);
      if (lastAttempt?.lessonId === e.lessonId) lastAttempt.first = e.quality;
    }
  }
  if (!lastAttempt || lastAttempt.first !== "unhelpful") return null;
  const dims = tagsOf(lastAttempt.lessonId);
  return dims?.length ? { lessonId: lastAttempt.lessonId, dimensions: [...dims] } : null;
}
