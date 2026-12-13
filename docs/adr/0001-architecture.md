# ADR-0001: Architektur und Stack

**Status:** Vorschlag (M0), Freigabe durch Projektinhaberin ausstehend · **Datum:** 13.12.2026

## Kontext
PRODUCT.md §6 empfiehlt TypeScript, Next.js/React, Postgres/Supabase mit RLS, PWA und einen serverseitigen Modelladapter. M0 verlangt Architekturentscheidung, Content-Schema, CI, Design-Tokens und einen durchgängigen Lernflow (Lektion 62).

## Entscheidung

| Ebene | Wahl (Version festgeschrieben) | Begründung |
|---|---|---|
| Framework | Next.js 16.5 (App Router), React 19.3, TypeScript 5.9 strict | SSG für alle 100 Lektionen (schneller LCP), Route Handlers für die API ab M1 |
| Styling | Token-CSS (Custom Properties) + CSS Modules | Tokens 1:1 aus PRODUCT.md §3, Light/Dark/System über `data-theme`, keine Laufzeit-CSS-Bibliothek |
| Schrift | Manrope Variable, selbst gehostet | Keine Drittanbieter-Requests |
| Validierung | Zod 4 | Ein Schema für Content, API und KI-Ausgaben; JSON Schema für die Redaktion wird daraus generiert |
| Learning Engine | Reine TS-Module in `src/lib/engine` | Deterministisch, auf Client und Server identisch, vollständig unit-getestet |
| Fortschrittsmodell | Append-only Event-Log, Zustand/XP werden abgeleitet | Offline-Konflikte durch Neuberechnung lösbar; XP-Idempotenz über `(type, source, cycle)` |
| Persistenz M0 | `ProgressRepository`, lokaler Adapter (localStorage) | Kein Login in M0, in der UI offen ausgewiesen |
| Persistenz M1 | Supabase EU: Auth (Magic Link), Postgres mit RLS `auth.uid() = user_id`, XP per RPC mit UNIQUE-Constraint | Datenmodell aus PRODUCT.md §4 |
| Tests | Vitest, Testing Library, Playwright + axe-core | DoD: Unit, E2E 390/1440, A11y, 320 px |
| CI | GitHub Actions: lint → typecheck → content:validate → test → build → e2e; separater `npm audit` (prod, high) | Jeder PR grün vor Review |

## Datenschutzentscheidungen in M0
- Freitexte (eigene Antworten, Reflexionen) werden **nie** gespeichert, auch nicht lokal. Das Event-Log enthält nur Lernereignisse.
- Lokale Warnung bei offensichtlichen Identifikatoren (E-Mail, Telefon, Adresse, Schulname); keine zuverlässige Redaction.
- Keine Analytics, keine Drittanbieter-Requests, Security-Header (nosniff, DENY, Referrer-Policy, Permissions-Policy).

## Abweichungen von PRODUCT.md (zur Prüfung)
1. **Accent-Textfarbe:** `#A56A16` erreicht auf `#F5F7F4` nur ca. 4,2:1. Für kleinen Text gilt im Light-Theme `--accent-ink: #8A5510` (AA). Flächen und Icons nutzen weiter `#A56A16`.
2. **Erste Wiederholung:** Nach Lektionsabschluss startet die Abrufkarte immer bei Stufe 0 (1 Tag), auch bei sicherer Selbsteinschätzung. Die Regel „schiebt eine Stufe weiter“ gilt ab der ersten verzögerten Wiederholung.
3. **Kompetenz-Tags:** v1-Content hat keine `skill_tags`. Bis v2 werden sie aus der Welt abgeleitet und als `skillTagsDerived` markiert.

## Konsequenzen
- v2-Content (`content/lessons/NNN.json`) überschreibt v1 pro Lektion; Schemafehler brechen den Build.
- Der Wechsel auf Supabase ändert nur den Repository-Adapter, nicht UI oder Engine.
