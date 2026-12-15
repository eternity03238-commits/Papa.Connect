/* Writes the v2 lesson JSON Schema – the contract for editorial deliveries. */
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { LessonV2, SafetyFile, UiCopy, WorldsFile } from "../src/content/schema";

const schema = z.toJSONSchema(LessonV2, { target: "draft-2020-12", io: "input" });
writeFileSync(
  "content/schema/lesson.v2.schema.json",
  JSON.stringify({ title: "PAPA CONNECT Lesson v2", ...schema }, null, 2) + "\n",
);
const worlds = z.toJSONSchema(WorldsFile, { target: "draft-2020-12", io: "input" });
writeFileSync(
  "content/schema/worlds.schema.json",
  JSON.stringify({ title: "PAPA CONNECT Worlds", ...worlds }, null, 2) + "\n",
);
const uiSchema = z.toJSONSchema(UiCopy, { target: "draft-2020-12", io: "input" });
writeFileSync("content/schema/ui.schema.json", JSON.stringify({ title: "PAPA CONNECT UI copy", ...uiSchema }, null, 2) + "\n");
const safetySchema = z.toJSONSchema(SafetyFile, { target: "draft-2020-12", io: "input" });
writeFileSync("content/schema/safety.schema.json", JSON.stringify({ title: "PAPA CONNECT Safety copy", ...safetySchema }, null, 2) + "\n");
console.log("content/schema: lesson.v2, worlds, ui, safety geschrieben");
