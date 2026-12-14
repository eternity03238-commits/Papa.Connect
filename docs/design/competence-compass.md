# D02 – Kompetenzkompass
Status: Design-Spezifikation, zur Implementierung und Abnahme. Keine Messung realer Elternkompetenz oder Beziehungsqualität.

## Darstellung
Titel „Dein Übungskompass“, Untertitel „Was du bisher im Training gezeigt hast“. Acht gleichwertige Achsen in fester Reihenfolge (Start oben, im Uhrzeigersinn): Eigenständigkeit (development_autonomy), Zuhören (listening), Gespräche (conversation), Kontakt (contact), Gefühle (emotional_safety), Stärken (strengths), Lernbegleitung (learning_support), Konflikte & Patchwork (conflict_patchwork).
Drei konzentrische Ringe und getrennte, diskrete Punkte pro Achse; keine ausgefüllte Radarfläche, keine Prozentzahl, keine Gesamtwertung. Fehlende Evidenz als neutraler offener Marker außerhalb der Stufen oder als fehlender Punkt mit Text „Noch nicht genügend Übungsbeispiele“. Keine Wertung null für fehlende Daten. Achsenlabels bei 320px durch nummerierte Markierungen plus sichtbare Legende ersetzen. Ab 640px direkte Labels, sofern ohne Überlappung. Mobile Liste mit identischen Daten immer verfügbar, bei 200% Zoom ohne horizontales Scrollen. Kein Rot-Grün-Leistungsranking.
## Zustände
- Noch nicht genügend Übungsbeispiele: noch keine verwertbare, dimensionbezogene Übungsevidenz; keine Bewertung.
- Erste Übung: mindestens eine zuordenbare Übung mit auswertbarer Antwort; nicht automatisch korrekt.
- In Übung: hilfreich demonstrierte Teilfähigkeit in wenigstens einem Fall, aber noch nicht wiederholt in unterschiedlichen Fällen.
- Wiederholt gezeigt: mindestens zwei hilfreiche Nachweise in unterschiedlichen Szenarien, davon einer zeitversetzt (Vorschlag: mindestens 1 Tag Abstand). Gleiche Choice-Wiederholung nicht als unabhängigen Nachweis zählen.
Diese Schwellen sind Designvorschläge; Engine/ADR muss sie bestätigen und versionieren. Selbstbericht, XP, Completion und bloßes Öffnen sind keine objektive Demonstration. Unbewertete freie Antworten nicht automatisch als hilfreich zählen. Keine Diagnose. Keine Abstufung wegen Inaktivität; stattdessen „Wiederholung empfohlen“ separat.
## Screenreader und Interaktion
SVG als dekorativ aria-hidden, falls die sichtbare semantische Liste vollständige Alternativinformation enthält. Liste als Überschrift + acht Zeilen mit Achse, Status, Anzahl relevanter Übungen und nächster freiwilliger Aktion. Interaktive Aktionen echte Buttons/Links, Fokus sichtbar, keine Hover-only-Information. Empfehlung begründen: „Du hast dazu bisher wenige unterschiedliche Situationen geübt.“ Kein Satz „Du bist schlecht im Zuhören“.
## Motion
Optional 240ms Einblenden eines neuen Markers; keine Bewegung bei prefers-reduced-motion, keine automatisch pulsierenden Elemente. Farbe zusätzlich durch Form und Statuslabel unterscheiden.
## Abnahme
320/390/1440 px, 200% Textzoom, Light/Dark, Screenreader-Reihenfolge, Tastatur; leeres Profil, ein Nachweis, gemischte Evidenz, fällige Wiederholung, alle Achsen mit mehreren Nachweisen. Test: kein XP/keine Selbsteinschätzung allein erhöht die Stufe; kein wiederholter identischer Item-Klick zählt als neuer Kontext.