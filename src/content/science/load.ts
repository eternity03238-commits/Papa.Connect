import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Lesson } from "../normalize";
import {
  AddonWorldFile,
  AiTestsFile,
  EVIDENCE_RELATION_LABELS,
  EvidenceFile,
  QuickCoachFile,
  RoleplayFile,
  STUDY_DESIGN_LABELS,
  type EvidenceRelation,
  type EvidenceSource,
  type QuickCard,
  type RoleplayScene,
  type ScienceAddon,
} from "./schema";

/**
 * Server-only loader for the optional Science & Connection layer.
 *
 * - Structural errors (schema, unknown source ids, options that do not exist in the lesson,
 *   duplicate lesson ids) throw, so a broken delivery never reaches a build.
 * - An add-on whose `base_version` or title no longer matches the lesson is *stale*: it is
 *   dropped (the lesson runs unchanged) and reported as a blocker by `content:validate`,
 *   because the editorial review must be repeated (S01/S02 "Review neu anstoßen").
 */

export interface ResolvedSource {
  id: string;
  citation: string;
  url: string;
  design: EvidenceSource["design"];
  designLabel: string;
  population: string;
  finding: string;
  limits: string;
}

export interface LessonScience {
  lessonId: number;
  aha: string;
  theory: string;
  sources: (ResolvedSource & { relation: EvidenceRelation; relationLabel: string })[];
  perspective: { unhelpfulOptionId: string; helpfulOptionId: string };
  variant: { prompt: string; modelAnswer: string };
  mission: { cue: string; action: string; simulationOnly: boolean };
  reflection: string;
  safety: ScienceAddon["safety"];
}

export interface ScienceFinding {
  severity: "blocker" | "warning";
  code: string;
  message: string;
  lessonIds: number[];
}

export interface ScienceBundle {
  sources: ResolvedSource[];
  byLesson: Map<number, LessonScience>;
  quick: QuickCard[];
  scenes: RoleplayScene[];
  aiTestCount: number;
  relations: number;
  findings: ScienceFinding[];
}

const read = (file: string) => JSON.parse(readFileSync(file, "utf8")) as unknown;

function parse<T>(
  schema: {
    safeParse: (
      v: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };
  },
  file: string,
): T {
  const r = schema.safeParse(read(file));
  if (!r.success)
    throw new Error(
      `${path.relative(process.cwd(), file)}: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
    );
  return r.data;
}

export function scienceRoot(contentRoot: string) {
  return path.join(contentRoot, "science", "v1");
}

export function loadScience(contentRoot: string, lessons: readonly Lesson[]): ScienceBundle {
  const root = scienceRoot(contentRoot);
  const empty: ScienceBundle = {
    sources: [],
    byLesson: new Map(),
    quick: [],
    scenes: [],
    aiTestCount: 0,
    relations: 0,
    findings: [],
  };
  if (!existsSync(path.join(root, "evidence.json"))) return empty;

  const evidence = parse(EvidenceFile, path.join(root, "evidence.json"));
  const sources: ResolvedSource[] = evidence.sources.map((s) => ({
    id: s.id,
    citation: s.citation,
    url: s.url,
    design: s.design,
    designLabel: STUDY_DESIGN_LABELS[s.design],
    population: s.population,
    finding: s.finding,
    limits: s.limits,
  }));
  const sourceById = new Map(sources.map((s) => [s.id, s]));
  const lessonById = new Map(lessons.map((l) => [l.id, l]));

  const addons: ScienceAddon[] = [];
  for (let w = 1; w <= 10; w++) {
    const file = path.join(root, `world-${String(w).padStart(2, "0")}.json`);
    if (!existsSync(file)) continue;
    const data = parse(AddonWorldFile, file);
    if (data.world !== w) throw new Error(`${file}: world must be ${w}`);
    addons.push(...data.lessons);
  }

  const findings: ScienceFinding[] = [];
  const byLesson = new Map<number, LessonScience>();
  const stale: number[] = [];
  const tagDrift: number[] = [];
  let relations = 0;

  for (const a of addons) {
    if (byLesson.has(a.lesson_id) || stale.includes(a.lesson_id))
      throw new Error(`content/science: duplicate add-on for lesson ${a.lesson_id}`);
    const lesson = lessonById.get(a.lesson_id);
    if (!lesson) throw new Error(`content/science: add-on for unknown lesson ${a.lesson_id}`);
    for (const e of a.evidence)
      if (!sourceById.has(e.source_id))
        throw new Error(
          `content/science: lesson ${a.lesson_id} cites unknown source ${e.source_id}`,
        );

    if (a.base_version !== lesson.version || a.title !== lesson.title) {
      stale.push(a.lesson_id);
      continue;
    }
    for (const [key, quality] of [
      ["unhelpful_option_id", "unhelpful"],
      ["helpful_option_id", "helpful"],
    ] as const) {
      const o = lesson.options.find((x) => x.id === a.perspective[key]);
      if (!o || o.quality !== quality)
        throw new Error(
          `content/science: lesson ${a.lesson_id} perspective.${key} "${a.perspective[key]}" is not the ${quality} option`,
        );
    }
    if (a.skill_tags.join() !== lesson.skillTags.join()) tagDrift.push(a.lesson_id);

    relations += a.evidence.length;
    byLesson.set(a.lesson_id, {
      lessonId: a.lesson_id,
      aha: a.aha,
      theory: a.theory,
      sources: a.evidence.map((e) => ({
        ...sourceById.get(e.source_id)!,
        relation: e.relation,
        relationLabel: EVIDENCE_RELATION_LABELS[e.relation],
      })),
      perspective: {
        unhelpfulOptionId: a.perspective.unhelpful_option_id,
        helpfulOptionId: a.perspective.helpful_option_id,
      },
      variant: { prompt: a.practice_variant.prompt, modelAnswer: a.practice_variant.model_answer },
      mission: {
        cue: a.mission.cue,
        action: a.mission.action,
        simulationOnly:
          a.mission.mode === "simulation_only" || a.safety === "C04_precedes_training",
      },
      reflection: a.reflection.prompt,
      safety: a.safety,
    });
  }

  if (stale.length)
    findings.push({
      severity: "blocker",
      code: "science_stale",
      message:
        "Add-on passt nicht mehr zur Lektion (base_version oder Titel geändert). Lektion läuft ohne Add-on; Fachreview neu anstoßen.",
      lessonIds: stale,
    });
  if (tagDrift.length)
    findings.push({
      severity: "warning",
      code: "science_skill_tags",
      message: "skill_tags des Add-ons weichen von der Lektion ab; maßgeblich bleibt die Lektion.",
      lessonIds: tagDrift,
    });
  const missing = lessons
    .filter((l) => !byLesson.has(l.id) && !stale.includes(l.id))
    .map((l) => l.id);
  if (missing.length)
    findings.push({
      severity: "warning",
      code: "science_missing",
      message: "Kein Science-Add-on; Lektion läuft unverändert.",
      lessonIds: missing,
    });

  const quickFile = path.join(root, "quick-coach.json");
  const quick = existsSync(quickFile) ? parse(QuickCoachFile, quickFile).cards : [];

  const sceneFile = path.join(root, "roleplay.json");
  const scenes = existsSync(sceneFile) ? parse(RoleplayFile, sceneFile).scenes : [];
  for (const sc of scenes)
    if (!lessonById.has(sc.lesson_id))
      throw new Error(
        `content/science/roleplay.json: ${sc.id} references unknown lesson ${sc.lesson_id}`,
      );

  const testFile = path.join(root, "ai-tests.json");
  const tests = existsSync(testFile) ? parse(AiTestsFile, testFile).cases : [];
  const sceneIds = new Set(scenes.map((sc) => sc.id));
  for (const t of tests)
    if (!sceneIds.has(t.scene_id))
      throw new Error(
        `content/science/ai-tests.json: ${t.id} references unknown scene ${t.scene_id}`,
      );

  return {
    sources,
    byLesson,
    quick,
    scenes,
    aiTestCount: tests.length,
    relations,
    findings,
  };
}
