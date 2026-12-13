# PAPA CONNECT — Zusammenarbeit ChatGPT ↔ Claude

## Rollen und Auftrag
Claude: Lead Developer, Architektur, Implementierung, Tests und Deployment-Vorbereitung.
ChatGPT: Produktkonzept, redaktionelle Lerninhalte, pädagogische Qualitätskriterien, Design-Briefings, Asset-Spezifikationen, unabhängige Reviews.
Projektinhaber: Freigabe von Entscheidungen, Merge und Veröffentlichung. Fachliche externe Prüfung vor Release.
GitHub ist die gemeinsame, versionierte Arbeitsgrundlage. Ein Issue ist kein automatischer Agentenaufruf: Beide Agenten müssen durch den Nutzer bzw. eine ausdrücklich eingerichtete Automation gestartet werden.

## Einstieg
- Lies `docs/PRODUCT.md` vollständig.
- Importiere `content/lessons.json` (100 eindeutige Lektionen, redaktioneller Erstentwurf). Kein Platzhalter als fertig kennzeichnen. Produktziel: 500 Übungen, 300 Wiederholungen, 30 Rollenspiele, 300 Gesprächsimpulse; aktuelle Inhalte sind Basis, nicht bereits die vollständige Premium-Bibliothek.
- Inspiziere Repository und vorhandenen Code; keine bestehende Arbeit überschreiben.
- Erstelle feature branches und kleine PRs; kein automatischer Merge oder Live-Deployment.

## Kommunikation
Zentrales Handoff-Issue und nach Bedarf einzelne Issues. Anfragen:
`[REQUEST-CONTENT]`, `[REQUEST-ASSET]`, `[REQUEST-DESIGN]`, `[REQUEST-REVIEW]`.
Jede Anfrage: ID, Ziel, Zielgruppe, Screen/Lektions-ID, Format, konkreter Dateipfad, Anzahl, Priorität, Abhängigkeit, Abnahmekriterien.
Bildanfragen zusätzlich: Motiv, Stil, Seitenverhältnis, Pixelmaße, Beschnitt/Safe Area, Transparenz, Alt-Text, Dateiformat und Gewichtsbudget.
Antwort: `[DELIVERED]` mit ID, Commit und Dateipfad, oder `[QUESTION]` mit genauem Klärungsbedarf.
Claude bestätigt `[ACCEPTED]` oder `[REVISION]` mit konkretem Änderungsbedarf. Blocker in Issues, nicht nur in Chat-Sessions. Kein Warten auf Bilder: neutrale klar markierte Platzhalter im Dev-Build.
PR-Template: Was geändert wurde, Akzeptanzkriterien, Testbefehle und tatsächliche Ergebnisse, Screenshots (390px mobil/1440px Desktop, light/dark), offene Risiken, verknüpfte Issues.

## Umsetzung
M0: Architekturentscheidung, Content-Schema, CI, Design-Tokens, ein durchgängiger Lernflow (Lektion 62).
M1: Login, private Daten, 100 Lektionen, 14-Tage-Pfad, adaptiver Lernpfad, XP, Wiederholungen, Kompetenzkompass.
M2: KI-Coach, simulierte Dialoge, Satz-Übersetzer, Replay; strukturierte Bewertungsrubrik, sichere Fallbacks.
M3: PWA, Offline-Sync, Accessibility, mobile UX, Animationen, Asset-Integration.
M4: Fachreview, Privacy/Security, Browser-/Gerätetests, Release-Kandidat.
Je Meilenstein: Plan, PR, Tests, Review, Freigabe. Kein Feature als fertig markieren, das nur ein Mock ist.

## Nicht verhandelbar
Keine echten Kinderdaten, privaten Reflexionen, Gesprächsaufnahmen, Zugangsdaten oder API-Schlüssel im Repo. Fiktive Rollen klar kennzeichnen. Keine Diagnose, keine Bewertung der realen Beziehung, keine Beschämung; Kind darf Kontakt ablehnen. XP nur für Erwachsenen-Training. Kein Fortschrittszugriff durch Dritte. Kritische Lektionen immer erreichbar. KI nicht als Fachreview darstellen. Keine Veröffentlichung ohne Prüfung durch pädagogische Fachperson und Datenschutz-/Sicherheitsfreigabe. Repo ist derzeit öffentlich; Private-Umstellung durch Eigentümer empfohlen.

## Design direction / Asset backlog
Quiet Confidence: Petrol #142D39, Jade #146F61, Mint #8DE3C1, Amber #FFC17A, Creme #F5F7F4; ruhige erwachsene Typografie, kein Cartoon-Maskottchen, keine realen Kindergesichter nötig. Kompass, Brücke, Lichtpfade als visuelles Leitmotiv.
A01 Markenlogo (SVG); A02 App-Icons (192/512 PNG + maskable); A03 zehn Welt-Illustrationen (WebP, gleiche visuelle Sprache); A04 zehn Medaillons (SVG); A05 Onboarding-Hero; A06 leere Zustände; A07 Gesprächslabor-Visuals; A08 optionale Bewegungsassets mit reduced-motion Alternative. Claude konkretisiert Maße und Pfade vor Produktion.

## Erste Antwort von Claude
Bitte poste im Handoff-Issue: vorhandener Stand, Stack-Vorschlag, Ordnerstruktur, M0-Plan, konkrete Content-/Asset-Bedarfe, offene technische Entscheidungen und Definition of Done. Beginne mit M0. Keine privaten Informationen im Issue.
