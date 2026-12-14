# ADR-0002: Übungskompass – Evidenzregeln

**Status:** angenommen (Umsetzung von D02) · **Datum:** 14.12.2026 · **Regelversion:** `COMPASS_RULES_VERSION = 1`

## Kontext
D02 beschreibt einen Kompass mit acht Achsen und diskreten Stufen, ohne Prozentwerte und ohne Gesamtwertung. Die Schwellen waren als Vorschlag markiert und sollten durch Engine/ADR bestätigt werden.

## Entscheidung
Implementiert in `src/lib/engine/compass.ts`, getestet in `tests/unit/compass.test.ts`.

| Stufe | Regel |
|---|---|
| Noch nicht genügend Übungsbeispiele | keine Übung in der Dimension (kein Nullwert, kein Punkt im Diagramm) |
| Erste Übung | ≥ 1 geübte Lektion der Dimension |
| In Übung | ≥ 1 Lektion, deren **erste Wahl** im Versuch hilfreich war |
| Wiederholt gezeigt | ≥ 2 **verschiedene** Lektionen mit hilfreicher erster Wahl, zwischen der ersten und der letzten ≥ 24 h |

**Evidenz:** Es zählt ausschließlich die erste `choice_submitted` nach einem `lesson_started`. Das ist die einzige objektiv bewertete Handlung. Dieselbe Lektion zählt pro Dimension höchstens einmal. Eine zweite Wahl nach dem Feedback („Andere Reaktion ausprobieren“) ist Lernen, aber kein Nachweis.

**Ausgeschlossen:** XP, Selbsteinschätzung, freie Antworten (unbewertet), Abschluss, Missionen, Öffnen. Lektionen, deren Kompetenz-Tags nur aus der Welt abgeleitet sind (v1-Content), zählen nicht. Damit wächst der Kompass mit jedem C03-Paket.

**Kein Abstieg** durch Inaktivität. Eine fällige Wiederholung in der Dimension wird separat als „Wiederholung empfohlen“ angezeigt.

## Konsequenzen
- Ändern sich die Regeln, wird `COMPASS_RULES_VERSION` erhöht. Weil alles aus dem Event-Log abgeleitet wird, gelten neue Regeln rückwirkend und konsistent.
- Mit KI-bewerteten freien Antworten (M2) kann eine Rubrik-Bewertung ≥ „gezeigt“ als zusätzliche Evidenzquelle hinzukommen. Das erfordert eine neue Regelversion und ein Review.
