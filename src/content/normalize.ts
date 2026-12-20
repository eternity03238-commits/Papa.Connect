import type { LessonV1, LessonV2, Quality, SkillDimension } from "./schema";

/** The one lesson shape the app consumes, independent of the source format. */
export interface Lesson {
  id: number;
  version: number;
  world: number;
  title: string;
  status: "draft" | "in_review" | "approved" | "retired";
  critical: boolean;
  safetyRef: string | null;
  sources: { title: string; url: string }[];
  challenge: boolean;
  skillTags: SkillDimension[];
  /** true while tags are derived from the world instead of editorially assigned. */
  skillTagsDerived: boolean;
  objective: string;
  scenario: { context: string | null; childLine: string };
  options: {
    id: string;
    text: string;
    quality: Quality;
    feedback: string;
    intent: string | null;
    mayLandAs: string | null;
  }[];
  freeTask: { prompt: string; modelAnswers: { style: string; text: string }[]; rubric: string[] };
  transfer: { scenario: string; prompt: string; modelAnswer: string | null };
  mission: string;
  reflection: string;
  recall: { prompt: string; answer: string | null }[];
  sourceFormat: 1 | 2;
}

/** Fachlich kritische Lektionen – jederzeit zugänglich (PRODUCT.md §2). */
export const CRITICAL_LESSON_IDS: readonly number[] = [28, 29, 44, 48, 62, 78];

/** Startpfad „14 Tage für mehr Verbindung“ (PRODUCT.md §2). */
export const START_PATH: readonly number[] = [
  44, 12, 9, 21, 26, 1, 62, 52, 17, 74, 33, 29, 78, 100,
];

/**
 * Interim mapping world → skill dimension until v2 content supplies `skill_tags`.
 * Marked as derived so the UI and analytics never present it as editorial truth.
 */
const WORLD_SKILLS: Record<number, SkillDimension[]> = {
  1: ["development_autonomy"],
  2: ["listening"],
  3: ["conversation"],
  4: ["contact"],
  5: ["emotional_safety"],
  6: ["strengths"],
  7: ["learning_support"],
  8: ["conflict_patchwork"],
  9: ["conflict_patchwork"],
  10: ["emotional_safety", "contact"],
};

export function normalizeV1(l: LessonV1): Lesson {
  const helpful = l.options.find((o) => o.id === "helpful");
  return {
    id: l.id,
    version: l.version,
    world: l.world,
    title: l.title,
    status: l.status,
    critical: CRITICAL_LESSON_IDS.includes(l.id),
    safetyRef: null,
    sources: [],
    challenge: l.challenge,
    skillTags: WORLD_SKILLS[l.world] ?? [],
    skillTagsDerived: true,
    objective: l.objective,
    scenario: { context: null, childLine: l.scenario },
    options: l.options.map((o) => ({
      id: o.id,
      text: o.text,
      quality: o.id,
      feedback: o.feedback,
      intent: null,
      mayLandAs: null,
    })),
    freeTask: {
      prompt: l.free_task,
      // v1 model equals the helpful option for all lessons; keep it, the UI labels it honestly.
      modelAnswers: [{ style: "direkt", text: l.model || helpful?.text || "" }],
      rubric: [l.rubric],
    },
    transfer: { scenario: l.transfer, prompt: l.transfer_task, modelAnswer: null },
    mission: l.mission,
    reflection: l.reflection,
    recall: [{ prompt: l.recall, answer: null }],
    sourceFormat: 1,
  };
}

export function normalizeV2(l: LessonV2): Lesson {
  return {
    id: l.id,
    version: l.version,
    world: l.world,
    title: l.title,
    status: l.status,
    critical: l.critical || CRITICAL_LESSON_IDS.includes(l.id),
    safetyRef: l.safety_ref ?? null,
    sources: l.sources,
    challenge: l.challenge,
    skillTags: l.skill_tags,
    skillTagsDerived: false,
    objective: l.objectives.join(" "),
    scenario: { context: l.scenario.context, childLine: l.scenario.child_line },
    options: l.options.map((o) => ({
      id: o.id,
      text: o.text,
      quality: o.quality,
      feedback: o.feedback,
      intent: o.intent,
      mayLandAs: o.may_land_as,
    })),
    freeTask: {
      prompt: l.free_task.prompt,
      modelAnswers: l.free_task.model_answers,
      rubric: l.free_task.rubric.map((r) => r.criterion),
    },
    transfer: {
      scenario: l.transfer.scenario,
      prompt: l.transfer.prompt,
      modelAnswer: l.transfer.model_answer,
    },
    mission: l.mission.text,
    reflection: l.reflection.prompt,
    recall: l.recall.map((r) => ({ prompt: r.prompt, answer: r.answer })),
    sourceFormat: 2,
  };
}
