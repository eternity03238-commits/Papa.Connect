import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadContent } from "@/content/load";
import { auditContent } from "@/content/quality";
import { CRITICAL_LESSON_IDS, START_PATH } from "@/content/normalize";
import { ContentFileV1, LessonV2 } from "@/content/schema";

const raw = JSON.parse(readFileSync("content/lessons.json", "utf8"));

describe("content/lessons.json (v1)", () => {
  const { lessons, worlds } = loadContent();

  it("contains 100 unique ids across 10 worlds", () => {
    expect(lessons).toHaveLength(100);
    expect(new Set(lessons.map((l) => l.id)).size).toBe(100);
    expect(worlds).toHaveLength(10);
    for (let w = 1; w <= 10; w++) expect(lessons.filter((l) => l.world === w)).toHaveLength(10);
  });

  it("marks every tenth lesson as challenge", () => {
    expect(lessons.filter((l) => l.challenge).map((l) => l.id)).toEqual([
      10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    ]);
  });

  it("flags all critical lessons", () => {
    for (const id of CRITICAL_LESSON_IDS)
      expect(lessons.find((l) => l.id === id)?.critical).toBe(true);
  });

  it("start path references existing lessons only", () => {
    expect(START_PATH).toHaveLength(14);
    for (const id of START_PATH) expect(lessons.some((l) => l.id === id)).toBe(true);
  });

  it("has no editorial blockers", () => {
    expect(auditContent(lessons).filter((f) => f.severity === "blocker")).toEqual([]);
  });

  it("rejects duplicate ids", () => {
    const broken = structuredClone(raw);
    broken.lessons[1].id = broken.lessons[0].id;
    expect(ContentFileV1.safeParse(broken).success).toBe(false);
  });

  it("rejects a missing helpful option", () => {
    const broken = structuredClone(raw);
    broken.lessons[0].options[0].id = "partial";
    broken.lessons[0].options[1].id = "partial";
    expect(ContentFileV1.safeParse(broken).success).toBe(false);
  });

  it("rejects unknown fields (strict)", () => {
    const broken = structuredClone(raw);
    broken.lessons[0].surprise = true;
    expect(ContentFileV1.safeParse(broken).success).toBe(false);
  });
});

const v2Sample = {
  id: 62,
  version: 2,
  world: 7,
  title: "Die berüchtigte Drei",
  status: "draft",
  review_status: "needs_expert_review",
  critical: true,
  challenge: false,
  skill_tags: ["learning_support"],
  objectives: ["Erst nach der eigenen Einschätzung des Kindes fragen, bevor bewertet wird."],
  scenario: { context: "Abends am Telefon.", child_line: "Papa, ich hab eine Drei in Mathe." },
  options: [
    {
      id: "a",
      text: "Warum hast du nicht mehr gelernt?",
      quality: "unhelpful",
      feedback: "f",
      intent: "i",
      may_land_as: "m",
    },
    {
      id: "b",
      text: "Wie zufrieden bist du selbst damit?",
      quality: "helpful",
      feedback: "f",
      intent: "i",
      may_land_as: "m",
    },
    {
      id: "c",
      text: "Hm. Okay.",
      quality: "partial",
      feedback: "f",
      intent: "i",
      may_land_as: "m",
    },
  ],
  free_task: {
    prompt: "p",
    model_answers: [
      { style: "kurz", text: "t" },
      { style: "empathisch", text: "t2" },
    ],
    rubric: [
      { dimension: "learning_support", criterion: "c", levels: { "0": "a", "1": "b", "2": "c" } },
    ],
  },
  transfer: { scenario: "s", prompt: "p", model_answer: "m" },
  mission: { text: "m", optional: true },
  reflection: { prompt: "r" },
  recall: [{ prompt: "p", answer: "a" }],
  source_category: "public_health_guidance",
};

describe("Lieferungen C01 / C06", () => {
  const { lessons, worlds } = loadContent();

  it("lädt Lektion 62 als v2 ohne redaktionelle Befunde", () => {
    const l62 = lessons.find((l) => l.id === 62)!;
    expect(l62.sourceFormat).toBe(2);
    expect(l62.options.every((o) => o.intent && o.mayLandAs)).toBe(true);
    expect(l62.options.some((o) => o.mayLandAs?.startsWith("Vielleicht kommt an"))).toBe(false);
    const findings = auditContent(lessons).filter((f) => f.lessonIds.includes(62));
    expect(findings).toEqual([]);
  });

  it("lädt Welt-Metadaten für alle zehn Welten", () => {
    expect(
      worlds.every((w) => w.description && w.learningPromise && w.badge && w.illustrationAlt),
    ).toBe(true);
    expect(worlds.every((w) => (w.description ?? "").length <= 140)).toBe(true);
  });

  it("bricht ab, wenn ein Welttitel von lessons.json abweicht", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pc-content-"));
    copyFileSync("content/lessons.json", path.join(dir, "lessons.json"));
    const worldsRaw = JSON.parse(readFileSync("content/worlds.json", "utf8"));
    worldsRaw[0].title = "Andere Welt";
    writeFileSync(path.join(dir, "worlds.json"), JSON.stringify(worldsRaw));
    expect(() => loadContent(dir)).toThrow(/differs/);
  });
});

describe("v2 overlay", () => {
  it("accepts a valid v2 lesson and overrides v1", () => {
    expect(LessonV2.safeParse(v2Sample).success).toBe(true);
    const dir = mkdtempSync(path.join(tmpdir(), "pc-content-"));
    copyFileSync("content/lessons.json", path.join(dir, "lessons.json"));
    mkdirSync(path.join(dir, "lessons"));
    writeFileSync(path.join(dir, "lessons", "062.json"), JSON.stringify(v2Sample));
    const lesson = loadContent(dir).lessons.find((l) => l.id === 62)!;
    expect(lesson.sourceFormat).toBe(2);
    expect(lesson.skillTagsDerived).toBe(false);
    expect(lesson.scenario.context).toBe("Abends am Telefon.");
  });

  it("fails the build when a v2 file name does not match its id", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pc-content-"));
    copyFileSync("content/lessons.json", path.join(dir, "lessons.json"));
    mkdirSync(path.join(dir, "lessons"));
    writeFileSync(path.join(dir, "lessons", "061.json"), JSON.stringify(v2Sample));
    expect(() => loadContent(dir)).toThrow(/does not match/);
  });
});
