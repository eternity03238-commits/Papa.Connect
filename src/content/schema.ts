import { z } from "zod";

/**
 * Content contracts.
 *
 * - `LessonV1` mirrors `content/lessons.json` exactly (strict: unknown keys fail).
 * - `LessonV2` is the target editorial standard (PRODUCT.md §2) that ChatGPT delivers
 *   per file in `content/lessons/NNN.json`. Its JSON Schema is exported to
 *   `content/schema/lesson.v2.schema.json` via `npm run content:schema`.
 * - `Lesson` (see normalize.ts) is the single shape the app consumes.
 */

export const SKILL_DIMENSIONS = [
  "development_autonomy",
  "listening",
  "conversation",
  "contact",
  "emotional_safety",
  "strengths",
  "learning_support",
  "conflict_patchwork",
] as const;
export const SkillDimension = z.enum(SKILL_DIMENSIONS);
export type SkillDimension = z.infer<typeof SkillDimension>;

export const SKILL_LABELS: Record<SkillDimension, string> = {
  development_autonomy: "Entwicklung & Autonomie",
  listening: "Zuhören",
  conversation: "Gesprächsführung",
  contact: "Kontaktgestaltung",
  emotional_safety: "Emotionale Sicherheit",
  strengths: "Stärkenfeedback",
  learning_support: "Lernbegleitung",
  conflict_patchwork: "Konflikt & Patchwork",
};

export const Quality = z.enum(["helpful", "partial", "unhelpful"]);
export type Quality = z.infer<typeof Quality>;

const text = z.string().trim().min(1);
const LessonId = z.number().int().min(1).max(100);
const WorldId = z.number().int().min(1).max(10);
export const ContentStatus = z.enum(["draft", "in_review", "approved", "retired"]);

/* ---------------------------------- v1 ---------------------------------- */

export const OptionV1 = z
  .object({
    id: Quality,
    text,
    feedback: text,
    score: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  })
  .strict();

export const LessonV1 = z
  .object({
    id: LessonId,
    world: WorldId,
    title: text,
    objective: text,
    scenario: text,
    options: z.array(OptionV1).length(3),
    free_task: text,
    model: text,
    transfer: text,
    transfer_task: text,
    rubric: text,
    mission: text,
    reflection: text,
    recall: text,
    challenge: z.boolean(),
    version: z.number().int().min(1),
    status: ContentStatus,
  })
  .strict()
  .superRefine((l, ctx) => {
    const ids = l.options.map((o) => o.id).sort();
    if (ids.join() !== "helpful,partial,unhelpful") {
      ctx.addIssue({
        code: "custom",
        message: "options must contain helpful, partial and unhelpful exactly once",
      });
    }
    const scoreFor = { helpful: 2, partial: 1, unhelpful: 0 } as const;
    for (const o of l.options) {
      if (o.score !== scoreFor[o.id]) {
        ctx.addIssue({
          code: "custom",
          message: `option ${o.id} must have score ${scoreFor[o.id]}`,
        });
      }
    }
  });

export const ContentFileV1 = z
  .object({
    version: z.literal(1),
    worlds: z.array(text).length(10),
    lessons: z.array(LessonV1).length(100),
  })
  .strict()
  .superRefine((f, ctx) => {
    const seen = new Set<number>();
    for (const l of f.lessons) {
      if (seen.has(l.id)) ctx.addIssue({ code: "custom", message: `duplicate lesson id ${l.id}` });
      seen.add(l.id);
      const expectedWorld = Math.ceil(l.id / 10);
      if (l.world !== expectedWorld) {
        ctx.addIssue({
          code: "custom",
          message: `lesson ${l.id} must be in world ${expectedWorld}`,
        });
      }
      if (l.challenge !== (l.id % 10 === 0)) {
        ctx.addIssue({
          code: "custom",
          message: `lesson ${l.id}: challenge flag must be ${l.id % 10 === 0}`,
        });
      }
    }
  });
export type ContentFileV1 = z.infer<typeof ContentFileV1>;
export type LessonV1 = z.infer<typeof LessonV1>;

/* ---------------------------------- v2 ---------------------------------- */

const RubricLevel = z
  .object({ "0": text, "1": text, "2": text })
  .strict()
  .describe("Observable descriptors: 0 = noch nicht, 1 = teilweise, 2 = gezeigt");

export const RubricCriterion = z
  .object({ dimension: SkillDimension, criterion: text, levels: RubricLevel })
  .strict();

export const OptionV2 = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    text,
    quality: Quality,
    feedback: text.describe("Individuelles Feedback zur konkreten Formulierung, 2–3 Sätze"),
    intent: text.describe("Split-Screen links: Was ich meine (fiktive Absicht des Erwachsenen)"),
    may_land_as: text.describe(
      "Split-Screen rechts: Was ankommen könnte (Möglichkeit, keine Vorhersage)",
    ),
  })
  .strict();

export const LessonV2 = z
  .object({
    $schema: z.string().optional(),
    id: LessonId,
    version: z.number().int().min(1),
    world: WorldId,
    title: text,
    status: ContentStatus,
    review_status: z.enum(["needs_editorial_review", "needs_expert_review", "approved"]),
    critical: z.boolean().default(false),
    challenge: z.boolean(),
    skill_tags: z.array(SkillDimension).min(1).max(3),
    objectives: z.array(text).min(1).max(2),
    scenario: z.object({ context: text, child_line: text }).strict(),
    options: z.array(OptionV2).length(3),
    free_task: z
      .object({
        prompt: text,
        model_answers: z
          .array(z.object({ style: z.enum(["kurz", "direkt", "empathisch"]), text }).strict())
          .min(2)
          .max(3),
        rubric: z.array(RubricCriterion).min(1).max(4),
      })
      .strict(),
    transfer: z.object({ scenario: text, prompt: text, model_answer: text }).strict(),
    mission: z.object({ text, optional: z.literal(true) }).strict(),
    reflection: z.object({ prompt: text }).strict(),
    recall: z
      .array(z.object({ prompt: text, answer: text }).strict())
      .min(1)
      .max(5),
    source_category: z.enum([
      "public_health_guidance",
      "developmental_psychology",
      "learning_science",
      "editorial",
    ]),
    sources: z.array(z.object({ title: text, url: z.string().url() }).strict()).default([]),
    changelog: z
      .array(z.object({ version: z.number().int(), date: text, note: text }).strict())
      .default([]),
  })
  .strict()
  .superRefine((l, ctx) => {
    const qualities = l.options.map((o) => o.quality).sort();
    if (qualities.join() !== "helpful,partial,unhelpful") {
      ctx.addIssue({
        code: "custom",
        message: "options need one helpful, one partial, one unhelpful",
      });
    }
    if (new Set(l.options.map((o) => o.id)).size !== 3) {
      ctx.addIssue({ code: "custom", message: "option ids must be unique" });
    }
  });
export type LessonV2 = z.infer<typeof LessonV2>;

/* -------------------------------------------------------------- worlds (C06) */

export const WorldMeta = z
  .object({
    id: WorldId,
    title: text,
    description: text.max(140),
    learning_promise: text,
    badge: z.object({ name: text, criterion: text }).strict(),
    illustration_alt: text,
  })
  .strict();
export const WorldsFile = z
  .array(WorldMeta)
  .length(10)
  .superRefine((ws, ctx) => {
    ws.forEach((w, i) => {
      if (w.id !== i + 1)
        ctx.addIssue({ code: "custom", message: `worlds[${i}] must have id ${i + 1}` });
    });
  });
export type WorldMeta = z.infer<typeof WorldMeta>;

/* ------------------------------------------------------ UI microcopy (C05) */

const Choice = <T extends z.ZodTypeAny>(id: T) => z.tuple([id, text]);
const Copy = z.object({ title: text, body: text, action: text }).strict();

export const LEARNING_TIMES = ["3", "5", "10", "flex"] as const;
export const CONTACT_FORMS = [
  "in_person",
  "phone",
  "video",
  "messages",
  "shared_activity",
  "other",
] as const;

export const AssessmentQuestion = z
  .object({
    id: z.string().regex(/^[a-z_]+$/),
    dimension: SkillDimension,
    scenario: text,
    options: z
      .array(
        z.object({ text, score: z.union([z.literal(0), z.literal(1), z.literal(2)]) }).strict(),
      )
      .length(3),
  })
  .strict()
  .superRefine((q, ctx) => {
    if (
      q.options
        .map((o) => o.score)
        .sort()
        .join() !== "0,1,2"
    ) {
      ctx.addIssue({
        code: "custom",
        message: `question ${q.id}: scores must be 0, 1 and 2 once each`,
      });
    }
  });

export const UiCopy = z
  .object({
    version: z.number().int().min(1),
    locale: z.literal("de"),
    review_status: z.enum(["needs_editorial_review", "needs_expert_review", "approved"]),
    onboarding: z
      .object({
        title: text,
        intro: text,
        goals: z
          .object({
            label: text,
            multiple: z.literal(true),
            options: z.array(Choice(SkillDimension)).length(8),
          })
          .strict(),
        learning_time: z
          .object({ label: text, options: z.array(Choice(z.enum(LEARNING_TIMES))).length(4) })
          .strict(),
        contact_form: z
          .object({
            label: text,
            multiple: z.literal(true),
            options: z.array(Choice(z.enum(CONTACT_FORMS))).length(6),
          })
          .strict(),
        assessment: z
          .object({
            title: text,
            intro: text,
            questions: z.array(AssessmentQuestion).length(8),
            result: text,
          })
          .strict(),
      })
      .strict(),
    empty: z
      .object({ today_done: Copy, review_empty: Copy, journal_empty: Copy, no_progress: Copy })
      .strict(),
    errors: z
      .object({ "401": Copy, "403": Copy, "409": Copy, "422": Copy, "429": Copy, "503": Copy })
      .strict(),
    offline: z
      .object({
        title: text,
        body: text,
        pending: text,
        synced: text,
        retry: text,
        local_only: text,
        logout_warning: text,
      })
      .strict(),
  })
  .strict()
  .superRefine((u, ctx) => {
    const dims = u.onboarding.assessment.questions.map((q) => q.dimension);
    if (new Set(dims).size !== 8)
      ctx.addIssue({ code: "custom", message: "assessment must cover all 8 dimensions once" });
    const positions = u.onboarding.assessment.questions.map((q) =>
      q.options.findIndex((o) => o.score === 2),
    );
    if (new Set(positions).size < 3)
      ctx.addIssue({ code: "custom", message: "best answer position must vary" });
  });
export type UiCopy = z.infer<typeof UiCopy>;
