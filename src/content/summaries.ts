import { getLessonScience, loadContent } from "./load";
import type { Lesson } from "./normalize";

/** Lightweight lesson data for client-side planning and lists (no answers/feedback). */
export interface LessonSummary {
  id: number;
  world: number;
  title: string;
  objective: string;
  childLine: string;
  critical: boolean;
  challenge: boolean;
  status: Lesson["status"];
  skillTags: Lesson["skillTags"];
  skillTagsDerived: boolean;
  recall: Lesson["recall"];
  transferScenario: string;
  /** v2 recall cards are self-contained; v1 needs the transfer scenario as context. */
  recallStandalone: boolean;
  helpfulAnswer: string;
  /** Science & Connection practice variant, used as rotating review card (S07). */
  variant: { prompt: string; modelAnswer: string } | null;
}

export function getSummaries(): LessonSummary[] {
  return loadContent().lessons.map((l) => ({
    id: l.id,
    world: l.world,
    title: l.title,
    objective: l.objective,
    childLine: l.scenario.childLine,
    critical: l.critical,
    challenge: l.challenge,
    status: l.status,
    skillTags: l.skillTags,
    skillTagsDerived: l.skillTagsDerived,
    recall: l.recall,
    transferScenario: l.transfer.scenario,
    recallStandalone: l.sourceFormat === 2,
    helpfulAnswer: l.options.find((o) => o.quality === "helpful")?.text ?? "",
    variant: getLessonScience(l.id)?.variant ?? null,
  }));
}

export function getWorlds() {
  return loadContent().worlds;
}
