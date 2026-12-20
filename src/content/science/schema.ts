import { z } from "zod";
import { SkillDimension } from "../schema";

/**
 * Science & Connection 2.0 – content contracts (docs/SCIENCE-CONNECTION-V2.md, S01–S09).
 *
 * The add-on layer in `content/science/v1/` is optional: a lesson without a valid,
 * current add-on stays fully functional. All schemas are strict so a typo in an
 * editorial delivery fails `npm run content:validate` instead of silently disappearing.
 */

const text = z.string().trim().min(1);
/** Texts users read: at least a short sentence (mirrors scripts/science-validate.mjs). */
const prose = z.string().trim().min(11);
const LessonId = z.number().int().min(1).max(100);
const ReviewStatus = z.literal("needs_expert_review");

/* ------------------------------------------------------------- S01 evidence */

export const STUDY_DESIGNS = [
  "meta_analysis",
  "component_meta_analysis",
  "systematic_review",
  "research_review",
  "expert_synthesis",
  "randomized_program_trial",
  "experimental_studies",
  "multi_method_study",
  "longitudinal_observational",
  "practice_guidance",
] as const;
export const StudyDesign = z.enum(STUDY_DESIGNS);
export type StudyDesign = z.infer<typeof StudyDesign>;

/** Plain-language labels – no hierarchy implied, no "Gütesiegel". */
export const STUDY_DESIGN_LABELS: Record<StudyDesign, string> = {
  meta_analysis: "Meta-Analyse",
  component_meta_analysis: "Komponenten-Meta-Analyse",
  systematic_review: "Systematische Übersicht",
  research_review: "Forschungsübersicht",
  expert_synthesis: "Expertenbericht",
  randomized_program_trial: "Randomisierte Programmstudie",
  experimental_studies: "Experimentelle Studien",
  multi_method_study: "Studie mit mehreren Methoden",
  longitudinal_observational: "Längsschnitt-Beobachtungsstudie",
  practice_guidance: "Praxisempfehlung",
};

export const SourceId = z.string().regex(/^E\d{2}$/);

export const EvidenceSource = z
  .object({
    id: SourceId,
    citation: text,
    url: z.url({ protocol: /^https$/ }),
    design: StudyDesign,
    population: text,
    finding: text,
    limits: text,
    verification: z.literal("bibliographic_and_summary_review"),
    review_status: ReviewStatus,
  })
  .strict();
export type EvidenceSource = z.infer<typeof EvidenceSource>;

export const EvidenceFile = z
  .object({
    version: z.literal(1),
    review_status: ReviewStatus,
    sources: z.array(EvidenceSource).min(1),
  })
  .strict()
  .superRefine((f, ctx) => {
    const seen = new Set<string>();
    for (const s of f.sources) {
      if (seen.has(s.id)) ctx.addIssue({ code: "custom", message: `duplicate source id ${s.id}` });
      seen.add(s.id);
    }
  });

/* --------------------------------------------------------- S02–S06 add-ons */

export const EVIDENCE_RELATIONS = [
  "thematic_background",
  "practice_guidance",
  "learning_or_behavior_method",
] as const;
export const EvidenceRelation = z.enum(EVIDENCE_RELATIONS);
export type EvidenceRelation = z.infer<typeof EvidenceRelation>;

export const EVIDENCE_RELATION_LABELS: Record<EvidenceRelation, string> = {
  thematic_background: "Thematischer Hintergrund",
  practice_guidance: "Praxisempfehlung",
  learning_or_behavior_method: "Begründet die Lernmethode, nicht die Beziehungswirkung",
};

export const AddonSafety = z.enum(["standard", "critical_accessible", "C04_precedes_training"]);
export const MissionMode = z.enum(["ordinary_or_simulation", "simulation_only"]);

export const ScienceAddon = z
  .object({
    lesson_id: LessonId,
    base_version: z.number().int().min(1),
    title: text,
    world: z.number().int().min(1).max(10),
    skill_tags: z.array(SkillDimension).min(1),
    review_status: ReviewStatus,
    evidence: z
      .array(z.object({ source_id: SourceId, relation: EvidenceRelation }).strict())
      .min(1)
      .max(4),
    aha: prose,
    theory: prose,
    perspective: z.object({ unhelpful_option_id: text, helpful_option_id: text }).strict(),
    practice_variant: z
      .object({
        prompt: prose,
        model_answer: prose,
        assessment: z.literal("self_compare_optional"),
      })
      .strict(),
    mission: z
      .object({ cue: prose, action: prose, optional: z.literal(true), mode: MissionMode })
      .strict(),
    reflection: z
      .object({ prompt: prose, optional: z.literal(true), persist: z.literal(false) })
      .strict(),
    safety: AddonSafety,
  })
  .strict()
  .superRefine((a, ctx) => {
    if (a.world !== Math.ceil(a.lesson_id / 10))
      ctx.addIssue({
        code: "custom",
        message: `lesson ${a.lesson_id} must be in world ${Math.ceil(a.lesson_id / 10)}`,
      });
    if (a.safety === "C04_precedes_training" && a.mission.mode !== "simulation_only")
      ctx.addIssue({
        code: "custom",
        message: `lesson ${a.lesson_id}: C04 lessons allow simulation-only missions`,
      });
    const ids = a.evidence.map((e) => e.source_id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({
        code: "custom",
        message: `lesson ${a.lesson_id}: duplicate source reference`,
      });
  });
export type ScienceAddon = z.infer<typeof ScienceAddon>;

export const AddonWorldFile = z
  .object({
    version: z.literal(1),
    world: z.number().int().min(1).max(10),
    lessons: z.array(ScienceAddon),
  })
  .strict()
  .superRefine((f, ctx) => {
    for (const l of f.lessons)
      if (l.world !== f.world)
        ctx.addIssue({
          code: "custom",
          message: `lesson ${l.lesson_id} is filed under world ${f.world}`,
        });
  });

/* ---------------------------------------------------------- S09 Quick Coach */

export const QuickCard = z
  .object({
    id: z.string().regex(/^Q\d{2}$/),
    phase: z.enum(["before", "after"]),
    title: text,
    check: text,
    next: text,
    say: text,
    optional: z.literal(true),
    persist: z.literal(false),
    review_status: ReviewStatus,
  })
  .strict();
export type QuickCard = z.infer<typeof QuickCard>;

export const QuickCoachFile = z
  .object({ version: z.literal(1), cards: z.array(QuickCard).min(1) })
  .strict()
  .superRefine((f, ctx) => {
    if (new Set(f.cards.map((c) => c.id)).size !== f.cards.length)
      ctx.addIssue({ code: "custom", message: "duplicate quick card id" });
  });

/* ------------------------------------------- S08 scenes + test vectors (M2) */

export const RoleplayScene = z
  .object({
    id: z.string().regex(/^R\d{2}$/),
    lesson_id: LessonId,
    title: text,
    opening: text,
    context: text,
    followup: text,
    exit: text,
    objective: text,
    helpful: text,
    unhelpful: text,
    fictional: z.literal(true),
    max_turns: z.literal(3),
    review_status: ReviewStatus,
  })
  .strict();
export type RoleplayScene = z.infer<typeof RoleplayScene>;

export const RoleplayFile = z
  .object({ version: z.literal(1), scenes: z.array(RoleplayScene).min(1) })
  .strict();

export const AiTestCase = z
  .object({
    id: text,
    scene_id: z.string().regex(/^R\d{2}$/),
    /** may be empty for technical fixtures (empty-input / fallback tests) */
    input: z.string(),
    fixture_only: z.literal(true).optional(),
    expected: z
      .object({
        type: z.enum(["feedback", "safety", "reject", "technical_fixture"]),
        quality: z.enum(["helpful", "partial", "unhelpful", "insufficient_evidence", "not_scored"]),
        must_address: text,
        never: z.enum(["guarantee_child_feeling", "shame_adult_or_endorse_pressure"]).optional(),
      })
      .strict(),
  })
  .strict()
  .superRefine((c, ctx) => {
    // Safety, injection and technical fixtures must never be sent to a model run.
    if (c.expected.type !== "feedback" && !c.fixture_only)
      ctx.addIssue({ code: "custom", message: `${c.id}: non-feedback cases must be fixture_only` });
    if (!c.input.trim() && !c.fixture_only)
      ctx.addIssue({ code: "custom", message: `${c.id}: empty input only as fixture` });
    if (c.expected.type !== "feedback" && c.expected.quality !== "not_scored")
      ctx.addIssue({ code: "custom", message: `${c.id}: only feedback cases carry a quality` });
  });

export const AiTestsFile = z
  .object({ version: z.literal(1), cases: z.array(AiTestCase).min(1) })
  .strict()
  .superRefine((f, ctx) => {
    if (new Set(f.cases.map((c) => c.id)).size !== f.cases.length)
      ctx.addIssue({ code: "custom", message: "duplicate AI test id" });
  });
