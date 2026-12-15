import safetyJson from "@content/safety/de.json";
import { SafetyFile } from "./schema";

/** C04 safety copy. Static, available without login, AI, network or consent. */
export const safety: SafetyFile = SafetyFile.parse(safetyJson);

export function contactById(id: string) {
  return safety.contacts.find((c) => c.id === id);
}
