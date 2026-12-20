import type { SkillDimension } from "@/content/schema";
import { progressFor, type LessonProgress } from "./progress";

export interface PlannableLesson {
  id: number;
  world: number;
  critical: boolean;
  skillTags: SkillDimension[];
}

export interface PlanInput {
  lessons: readonly PlannableLesson[];
  progress: Map<number, LessonProgress>;
  now: string;
  goals?: readonly SkillDimension[];
  startPath?: readonly number[];
  /** lesson ids completed most recently first – for variety and "max two similar in a row" */
  recentLessonIds?: readonly number[];
  /**
   * S07: after an unhelpful first choice, suggest a *different* lesson of the same dimension
   * in the next slot (as next in priority mode, as first alternative on the start path).
   */
  followUp?: { lessonId: number; dimensions: readonly SkillDimension[] } | null;
}

export interface SessionPlan {
  reviews: number[]; // ≤ 3 due reviews, most overdue first
  next: number | null; // 1 new lesson
  alternatives: number[]; // user may switch the suggestion
  reason: "start_path" | "priority" | "all_done";
  /** lesson suggested because it trains the dimension of a recent difficult first choice */
  followUp: number | null;
}

export const MAX_REVIEWS_PER_SESSION = 3;

/** Priority = 4*critical_gap + 2*due + 1.5*recent_difficulty + 1*user_goal + 0.5*variety (features 0..1). */
export function priority(
  lesson: PlannableLesson,
  p: LessonProgress,
  ctx: { now: string; goals: readonly SkillDimension[]; recentWorlds: readonly number[] },
): number {
  const open = p.status === "unseen" || p.status === "skipped" || p.status === "in_progress";
  const criticalGap = lesson.critical && open ? 1 : 0;
  const due = p.review && p.review.dueAt <= ctx.now ? 1 : 0;
  const recentDifficulty = p.lastChoice === "unhelpful" ? 1 : p.lastChoice === "partial" ? 0.5 : 0;
  const userGoal = lesson.skillTags.some((s) => ctx.goals.includes(s)) ? 1 : 0;
  const variety = ctx.recentWorlds[0] === lesson.world ? 0 : 1;
  return 4 * criticalGap + 2 * due + 1.5 * recentDifficulty + 1 * userGoal + 0.5 * variety;
}

export function planSession(input: PlanInput): SessionPlan {
  const {
    lessons,
    progress,
    now,
    goals = [],
    startPath = [],
    recentLessonIds = [],
    followUp = null,
  } = input;
  const worldOf = new Map(lessons.map((l) => [l.id, l.world]));
  const recentWorlds = recentLessonIds.map((id) => worldOf.get(id) ?? 0);

  const reviews = lessons
    .map((l) => progressFor(progress, l.id))
    .filter((p) => p.review && p.review.dueAt <= now)
    .sort((a, b) => a.review!.dueAt.localeCompare(b.review!.dueAt) || a.lessonId - b.lessonId)
    .slice(0, MAX_REVIEWS_PER_SESSION)
    .map((p) => p.lessonId);

  const isOpen = (id: number) => {
    const s = progressFor(progress, id).status;
    return s === "unseen" || s === "in_progress" || s === "skipped";
  };

  const pathNext = startPath.find(isOpen);
  // Max two lessons of the same world in a row – only filter if an alternative exists.
  const twoSame =
    recentWorlds.length >= 2 && recentWorlds[0] === recentWorlds[1] ? recentWorlds[0] : null;

  const ranked = lessons
    .filter((l) => isOpen(l.id))
    .map((l) => ({
      l,
      score: priority(l, progressFor(progress, l.id), { now, goals, recentWorlds }),
    }))
    .sort((a, b) => b.score - a.score || a.l.id - b.l.id);
  const varied = twoSame ? ranked.filter((r) => r.l.world !== twoSame) : ranked;
  const pool = varied.length ? varied : ranked;

  const followUpId =
    followUp &&
    pool.find(
      (r) =>
        r.l.id !== followUp.lessonId &&
        r.l.id !== pathNext &&
        r.l.skillTags.some((t) => followUp.dimensions.includes(t)),
    )?.l.id;
  const follow = followUpId ?? null;

  if (pathNext !== undefined) {
    const rest = pool.map((r) => r.l.id).filter((id) => id !== pathNext && id !== follow);
    return {
      reviews,
      next: pathNext,
      alternatives: (follow !== null ? [follow, ...rest] : rest).slice(0, 2),
      reason: "start_path",
      followUp: follow,
    };
  }
  if (!pool.length)
    return { reviews, next: null, alternatives: [], reason: "all_done", followUp: null };
  const order =
    follow !== null
      ? [follow, ...pool.map((r) => r.l.id).filter((id) => id !== follow)]
      : pool.map((r) => r.l.id);
  return {
    reviews,
    next: order[0]!,
    alternatives: order.slice(1, 3),
    reason: "priority",
    followUp: follow,
  };
}
