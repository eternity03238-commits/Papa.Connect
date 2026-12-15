import type { Lesson } from "./normalize";

/**
 * Editorial quality findings. These do NOT fail the build (the content is an
 * acknowledged first draft), but they are reported in CI and block `approved`.
 */
export interface Finding {
  code: string;
  severity: "warning" | "blocker";
  lessonIds: number[];
  message: string;
}

const PLACEHOLDER = /\b(TODO|TBD|lorem|ipsum|xxx)\b|\[\s*\]/i;

export function auditContent(lessons: Lesson[]): Finding[] {
  const findings: Finding[] = [];

  const repeated = (label: string, code: string, pick: (l: Lesson) => string) => {
    const groups = new Map<string, number[]>();
    for (const l of lessons) groups.set(pick(l), [...(groups.get(pick(l)) ?? []), l.id]);
    for (const [value, ids] of groups) {
      if (ids.length >= 5) {
        findings.push({
          code,
          severity: "warning",
          lessonIds: ids,
          message: `${label} ist in ${ids.length} Lektionen identisch: „${value.slice(0, 60)}“`,
        });
      }
    }
  };

  repeated(
    "Teilweise passende Option",
    "partial-generic",
    (l) => l.options.find((o) => o.quality === "partial")?.text ?? "",
  );
  repeated("Freie Aufgabe", "free-task-generic", (l) => l.freeTask.prompt);
  repeated("Reflexionsfrage", "reflection-generic", (l) => l.reflection);
  repeated("Abrufimpuls", "recall-generic", (l) => l.recall[0]?.prompt ?? "");

  const feedbackTemplated = lessons
    .filter((l) => l.options.every((o) => o.feedback.includes(l.objective)))
    .map((l) => l.id);
  if (feedbackTemplated.length) {
    findings.push({
      code: "feedback-templated",
      severity: "warning",
      lessonIds: feedbackTemplated,
      message:
        "Feedback wiederholt nur das Lernziel und geht nicht auf die konkrete Formulierung ein",
    });
  }

  const modelEqualsOption = lessons
    .filter(
      (l) =>
        l.freeTask.modelAnswers.length === 1 &&
        l.options.some((o) => o.text === l.freeTask.modelAnswers[0]?.text),
    )
    .map((l) => l.id);
  if (modelEqualsOption.length) {
    findings.push({
      code: "model-equals-option",
      severity: "warning",
      lessonIds: modelEqualsOption,
      message: "Musterantwort ist identisch mit einer Auswahloption",
    });
  }

  const noPerspectives = lessons
    .filter((l) => l.options.some((o) => !o.intent || !o.mayLandAs))
    .map((l) => l.id);
  if (noPerspectives.length) {
    findings.push({
      code: "no-perspectives",
      severity: "warning",
      lessonIds: noPerspectives,
      message: "Keine Perspektiven für den Split-Screen (intent / may_land_as)",
    });
  }

  const derivedSkills = lessons.filter((l) => l.skillTagsDerived).map((l) => l.id);
  if (derivedSkills.length) {
    findings.push({
      code: "skills-derived",
      severity: "warning",
      lessonIds: derivedSkills,
      message: "Kompetenz-Tags sind aus der Welt abgeleitet, nicht redaktionell vergeben",
    });
  }

  for (const l of lessons) {
    const blob = JSON.stringify(l);
    if (PLACEHOLDER.test(blob)) {
      findings.push({
        code: "placeholder",
        severity: "blocker",
        lessonIds: [l.id],
        message: "Platzhaltertext gefunden",
      });
    }
    if (l.status === "approved" && findings.some((f) => f.lessonIds.includes(l.id))) {
      findings.push({
        code: "approved-with-findings",
        severity: "blocker",
        lessonIds: [l.id],
        message: "Lektion ist freigegeben, hat aber offene redaktionelle Befunde",
      });
    }
  }

  // Length cue: if the helpful option is usually the longest, it can be guessed without reading.
  const v2 = lessons.filter((l) => l.sourceFormat === 2);
  const longestHelpful = v2.filter((l) => {
    const sorted = [...l.options].sort((a, b) => b.text.length - a.text.length);
    return (
      sorted[0]?.quality === "helpful" &&
      sorted[0].text.length >= 1.4 * (sorted[1]?.text.length ?? 0)
    );
  });
  if (v2.length >= 5 && longestHelpful.length / v2.length > 0.25) {
    findings.push({
      code: "helpful-length-cue",
      severity: "warning",
      lessonIds: longestHelpful.map((l) => l.id),
      message: `Hilfreiche Option ist deutlich die längste (≥ 1,4×) in ${longestHelpful.length} von ${v2.length} v2-Lektionen`,
    });
  }

  // Feedback depth: the editorial standard asks for 2–3 sentences incl. a concrete next step.
  const thin = v2.filter(
    (l) => l.options.filter((o) => (o.feedback.match(/[.!?](\s|$)/g) ?? []).length < 2).length >= 2,
  );
  if (thin.length) {
    findings.push({
      code: "feedback-thin",
      severity: "warning",
      lessonIds: thin.map((l) => l.id),
      message: `Mindestens zwei Feedbacks bestehen aus nur einem Satz (Standard: 2–3 Sätze mit nächstem Schritt)`,
    });
  }

  // Correct-answer position should vary (QA / Definition of Done).
  const positions = [0, 1, 2].map(
    (p) => lessons.filter((l) => l.options[p]?.quality === "helpful").length,
  );
  if (Math.min(...positions) < lessons.length * 0.2) {
    findings.push({
      code: "helpful-position-skew",
      severity: "blocker",
      lessonIds: [],
      message: `Hilfreiche Antwort ist ungleich verteilt: ${positions.join("/")}`,
    });
  }

  return findings;
}
