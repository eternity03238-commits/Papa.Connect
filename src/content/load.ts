import { existsSync, readdirSync, readFileSync } from "node:fs";
import { safety } from "./safety";
import path from "node:path";
import { ContentFileV1, LessonV2, WorldsFile } from "./schema";
import { normalizeV1, normalizeV2, type Lesson } from "./normalize";
import { loadScience, type LessonScience, type ScienceBundle } from "./science/load";

/**
 * Server-only content loader. Reads v1 (`content/lessons.json`) and overlays any
 * v2 per-lesson files (`content/lessons/NNN.json`). Throws on invalid content so a
 * broken delivery can never reach a build.
 */

export interface World {
  id: number;
  title: string;
  description: string | null;
  learningPromise: string | null;
  badge: { name: string; criterion: string } | null;
  illustrationAlt: string | null;
}

export interface ContentBundle {
  worlds: World[];
  lessons: Lesson[];
  /** Optional Science & Connection layer (content/science/v1). */
  science: ScienceBundle;
}

let cache: ContentBundle | null = null;

export function contentRoot(): string {
  return path.join(process.cwd(), "content");
}

const SOS_CATEGORY_IDS = new Set(safety.sos.categories.map((c) => c.id));

export function loadContent(root = contentRoot()): ContentBundle {
  if (cache && root === contentRoot()) return cache;

  const v1 = ContentFileV1.parse(JSON.parse(readFileSync(path.join(root, "lessons.json"), "utf8")));
  const byId = new Map<number, Lesson>(v1.lessons.map((l) => [l.id, normalizeV1(l)]));

  const v2Dir = path.join(root, "lessons");
  if (existsSync(v2Dir)) {
    for (const file of readdirSync(v2Dir).filter((f) => /^\d{3}\.json$/.test(f))) {
      const parsed = LessonV2.safeParse(JSON.parse(readFileSync(path.join(v2Dir, file), "utf8")));
      if (!parsed.success) {
        throw new Error(
          `content/lessons/${file}: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
        );
      }
      if (Number(file.slice(0, 3)) !== parsed.data.id) {
        throw new Error(`content/lessons/${file}: file name does not match id ${parsed.data.id}`);
      }
      const ref = parsed.data.safety_ref;
      if (ref && !SOS_CATEGORY_IDS.has(ref)) {
        throw new Error(`content/lessons/${file}: safety_ref "${ref}" is not a C04 SOS category`);
      }
      byId.set(parsed.data.id, normalizeV2(parsed.data));
    }
  }

  const metaPath = path.join(root, "worlds.json");
  const meta = existsSync(metaPath)
    ? WorldsFile.parse(JSON.parse(readFileSync(metaPath, "utf8")))
    : null;
  meta?.forEach((m, i) => {
    if (m.title !== v1.worlds[i])
      throw new Error(`content/worlds.json: title of world ${m.id} differs from lessons.json`);
  });

  const bundle: ContentBundle = {
    worlds: v1.worlds.map((title, i) => {
      const m = meta?.[i];
      return {
        id: i + 1,
        title,
        description: m?.description ?? null,
        learningPromise: m?.learning_promise ?? null,
        badge: m?.badge ?? null,
        illustrationAlt: m?.illustration_alt ?? null,
      };
    }),
    lessons: [...byId.values()].sort((a, b) => a.id - b.id),
    science: undefined as unknown as ScienceBundle,
  };
  bundle.science = loadScience(root, bundle.lessons);
  if (root === contentRoot()) cache = bundle;
  return bundle;
}

export function getLesson(id: number): Lesson | undefined {
  return loadContent().lessons.find((l) => l.id === id);
}

export function getLessonScience(id: number): LessonScience | undefined {
  return loadContent().science.byLesson.get(id);
}
