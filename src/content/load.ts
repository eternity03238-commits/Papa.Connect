import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ContentFileV1, LessonV2 } from "./schema";
import { normalizeV1, normalizeV2, type Lesson } from "./normalize";

/**
 * Server-only content loader. Reads v1 (`content/lessons.json`) and overlays any
 * v2 per-lesson files (`content/lessons/NNN.json`). Throws on invalid content so a
 * broken delivery can never reach a build.
 */

export interface ContentBundle {
  worlds: { id: number; title: string }[];
  lessons: Lesson[];
}

let cache: ContentBundle | null = null;

export function contentRoot(): string {
  return path.join(process.cwd(), "content");
}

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
      byId.set(parsed.data.id, normalizeV2(parsed.data));
    }
  }

  const bundle: ContentBundle = {
    worlds: v1.worlds.map((title, i) => ({ id: i + 1, title })),
    lessons: [...byId.values()].sort((a, b) => a.id - b.id),
  };
  if (root === contentRoot()) cache = bundle;
  return bundle;
}

export function getLesson(id: number): Lesson | undefined {
  return loadContent().lessons.find((l) => l.id === id);
}
