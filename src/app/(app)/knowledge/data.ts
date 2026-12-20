import { loadContent } from "@/content/load";
import type { SkillDimension } from "@/content/schema";
import type { ResolvedSource } from "@/content/science/load";

export interface KnowledgeLesson {
  id: number;
  world: number;
  title: string;
  skillTags: SkillDimension[];
  aha: string;
}

export interface KnowledgeSource extends ResolvedSource {
  lessonIds: number[];
  topics: SkillDimension[];
}

/** Library data for the client (no answers, no feedback texts). */
export function getKnowledge() {
  const { lessons, science, worlds } = loadContent();
  const items: KnowledgeLesson[] = lessons
    .filter((l) => science.byLesson.has(l.id))
    .map((l) => ({
      id: l.id,
      world: l.world,
      title: l.title,
      skillTags: l.skillTags,
      aha: science.byLesson.get(l.id)!.aha,
    }));
  const sources: KnowledgeSource[] = science.sources.map((src) => {
    const lessonIds = [...science.byLesson.values()]
      .filter((x) => x.sources.some((r) => r.id === src.id))
      .map((x) => x.lessonId);
    const topics = new Set<SkillDimension>();
    for (const id of lessonIds)
      for (const t of lessons.find((l) => l.id === id)!.skillTags) topics.add(t);
    return { ...src, lessonIds, topics: [...topics] };
  });
  return { lessons: items, sources, worlds: worlds.map((w) => ({ id: w.id, title: w.title })) };
}
