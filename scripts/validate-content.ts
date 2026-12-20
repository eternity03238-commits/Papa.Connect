/* Validates all lesson content. Exit 1 on schema errors or editorial blockers. */
import { loadContent } from "../src/content/load";
import { auditContent } from "../src/content/quality";
import { ui } from "../src/content/ui";
import { safety } from "../src/content/safety";

try {
  const { lessons, worlds, science } = loadContent();
  const findings = [...auditContent(lessons), ...science.findings];
  const blockers = findings.filter((f) => f.severity === "blocker");
  const v2 = lessons.filter((l) => l.sourceFormat === 2).length;

  console.log(
    `✔ Sicherheitstexte gültig: ${safety.contacts.length} Hilfeangebote, ${safety.sos.categories.length} SOS-Kategorien, Stand ${safety.verified_on} (${safety.review_status})`,
  );
  console.log(
    `✔ UI-Texte gültig: ${ui.onboarding.assessment.questions.length} Einstiegsfragen, ${Object.keys(ui.errors).length} Fehlerzustände`,
  );
  console.log(
    `✔ Schema gültig: ${lessons.length} Lektionen in ${worlds.length} Welten (v2: ${v2}, v1: ${lessons.length - v2})`,
  );
  console.log(
    `✔ Science-Layer gültig: ${science.byLesson.size} Add-ons, ${science.sources.length} Quellen, ${science.relations} Zuordnungen, ${science.quick.length} Quick-Karten, ${science.scenes.length} Szenen, ${science.aiTestCount} KI-Sollfälle (alle needs_expert_review)`,
  );
  for (const f of findings) {
    const ids =
      f.lessonIds.length > 12 ? `${f.lessonIds.length} Lektionen` : f.lessonIds.join(", ");
    console.log(
      `${f.severity === "blocker" ? "✖" : "⚠"} [${f.code}] ${f.message}${ids ? ` (${ids})` : ""}`,
    );
  }
  if (blockers.length) {
    console.error(`\n${blockers.length} Blocker – Content kann nicht ausgeliefert werden.`);
    process.exit(1);
  }
  console.log(
    `\nKeine Blocker. ${findings.length} redaktionelle Hinweise (Content-Status: Entwurf).`,
  );
} catch (err) {
  console.error("✖ Content ungültig:\n", err instanceof Error ? err.message : err);
  process.exit(1);
}
