import { loadContent } from "./load";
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
  recall: Lesson["recall"];
  transferScenario: string;
  helpfulAnswer: string;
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
    recall: l.recall,
    transferScenario: l.transfer.scenario,
    helpfulAnswer: l.options.find((o) => o.quality === "helpful")?.text ?? "",
  }));
}

export function getWorlds() {
  return loadContent().worlds;
}
