# Science & Connection 2.0 – Umsetzungsstand (Claude, 20.12.2026)

Grundlage: `docs/SCIENCE-CONNECTION-V2.md` (S01–S12), Content aus PR #30. Alles bleibt **needs_expert_review**; keine fachliche Freigabe, kein Merge, kein Deploy.

| Paket | Stand | Wo |
|---|---|---|
| S01 Evidenz-Registry | umgesetzt: striktes Zod-Schema, Quellenrolle je Lektion, Studientyp, Population, Ergebnis, Grenze, Prüfstatus | `src/content/science/schema.ts`, `load.ts` |
| S02–S06 Lektion | umgesetzt für alle 100 Add-ons: Aha erst nach der Wahl (ein Aufklapp-Button), „Warum könnte das helfen?“ mit Quellen, Perspektivlabor (ungünstig/hilfreich, Absicht → mögliche Wirkung), Wenn-dann-Mission (Ausprobieren / Fiktiv üben / Später; 47/48/50 nur Simulation) | `src/components/science`, `LessonFlow.tsx` |
| Übungsvariante | als Abruf-Karte in der Wiederholung (Zyklus 3) und in „Wissen“ je Lektion | `ReviewSession.tsx`, `/knowledge/[id]` |
| Reflexion | Add-on-Reflexion in „Wissen“, nur im Arbeitsspeicher | `/knowledge/[id]` |
| S07 Lernengine | `REVIEW_INTERVAL_DAYS` 1/3/7/14/30 unverändert; Rotation `cycle % 4` (Abruf 0/1/2, Variante); Folgevorschlag nach ungünstiger *erster* Wahl (gleiche Dimension, andere Lektion); keine neuen Events, keine neuen XP, kein Prozentwert | `src/lib/engine/variation.ts`, `planner.ts` |
| S08 KI | **nicht aktiviert** (ADR-0003, C04/C07 offen). Nur der Antwortvertrag als Zod (`feedback`/`safety`/`fallback`, max. 2 Quellen aus Allowlist) + Tests; Szenen und 40 Sollfälle werden validiert | `src/content/science/ai-contract.ts` |
| S09 Quick Coach | umgesetzt unter `/call` und `/call/after`: 1–3 Karten, eine Karte pro Schritt, Überspringen/Beenden, „Nicht jetzt“, „Üben ohne Anruf“, kein XP, nichts gespeichert; Einstieg auf „Heute“, Navigation „Anruf“ aktiv | `src/app/(app)/call` |
| S10 Design | bestehende Tokens und Komponenten; Bibliothek „Wissen“ (Lektionen/Quellen, Filter Thema + Studientyp, lokale Suche, Quellendetail) | `src/app/(app)/knowledge` |
| S11 Abnahme | Zod + Loader + `content:validate` + unabhängiges `content:science` in CI; Unit- und E2E-Tests (siehe PR) | `tests/unit/science.test.tsx`, `tests/e2e/science.spec.ts` |
| S12 Evaluation | Release-Gate, nicht Teil dieses Codes | – |

## Laufzeitverhalten
- Fehlendes Add-on: Lektion läuft unverändert, keine leere Aha-Karte.
- Veraltetes Add-on (`base_version` oder Titel weicht ab): wird ausgeblendet und von `content:validate` als Blocker gemeldet (Fachreview neu anstoßen).
- Strukturfehler (Schema, unbekannte Quelle, falsche Option, doppelte Lektion): Build bricht ab.
- Der interne Code „C04“ wird in Texten als Link „Hilfeweg (Hilfe und Notruf)“ dargestellt.
