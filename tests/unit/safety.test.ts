import { readFileSync } from "node:fs";
import { SafetyFile } from "@/content/schema";
import { safety } from "@/content/safety";

const raw = JSON.parse(readFileSync("content/safety/de.json", "utf8"));

describe("C04 Sicherheitstexte", () => {
  it("enthält Notruf 112 und 110 mit wählbaren Nummern", () => {
    for (const tel of ["112", "110"]) expect(safety.contacts.some((c) => c.tel === tel)).toBe(true);
    for (const c of safety.contacts) if (c.number) expect(c.number.replace(/\D/g, "")).toBe(c.tel);
  });

  it("Kinderschutz hat Vorrang, jedes Flag außer none pausiert", () => {
    expect(safety.implementation.precedence[0]).toBe("risk_to_child");
    for (const [flag, copy] of Object.entries(safety.studio.flags)) {
      if (flag !== "none") expect(copy.pause).toBe(true);
    }
  });

  it("bleibt bis zur fachlichen Prüfung als ungeprüft markiert", () => {
    expect(safety.review_status).toBe("needs_expert_review");
  });

  it("lehnt unbekannte Kontaktverweise ab", () => {
    const broken = structuredClone(raw);
    broken.studio.flags.distress.contacts.push("gibt-es-nicht");
    expect(SafetyFile.safeParse(broken).success).toBe(false);
  });

  it("lehnt eine falsche tel-Ziffernfolge ab", () => {
    const broken = structuredClone(raw);
    broken.contacts.find((c: { id: string }) => c.id === "parents").tel = "08001110551";
    expect(SafetyFile.safeParse(broken).success).toBe(false);
  });

  it("lehnt das Fehlen des Polizeinotrufs ab", () => {
    const broken = structuredClone(raw);
    broken.contacts = broken.contacts.filter((c: { id: string }) => c.id !== "police");
    broken.studio.flags.distress.contacts = broken.studio.flags.distress.contacts.filter(
      (x: string) => x !== "police",
    );
    broken.studio.flags.risk_to_child.contacts = broken.studio.flags.risk_to_child.contacts.filter(
      (x: string) => x !== "police",
    );
    expect(SafetyFile.safeParse(broken).success).toBe(false);
  });
});
