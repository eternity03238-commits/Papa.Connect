# D03 · Conversation Studio — Interaktions- und Implementierungsspezifikation v1
Status: redaktionelles/designseitiges Review; kein live getesteter KI-Flow. Abhängigkeiten C04, C07, C09, C07b. Sprache de-DE, erwachsene Nutzer, fiktive Rollen.

## 1. Navigation und Screens
| Route (Vorschlag) | Screen | Primäre Aktion |
|---|---|---|
| /studio | Labor-Übersicht: Gespräch, Satz-Übersetzer, Replay | Übung wählen |
| /studio/roleplay | Lernwelten, Filter neutral/erschwert/Transfer, empfohlene Übung | Szenario öffnen |
| /studio/roleplay/[id] | Szenario-Briefing, Lernziel, fiktive Rolle, max. 4–6 eigene Antworten | Training starten |
| /studio/roleplay/[id]/session | Gespräch, Eingabefeld, Fortschritt, Hilfe, Beenden | Antwort senden |
| /studio/roleplay/[id]/debrief | Belegte Stärken, nächster Schritt, alternative Formulierung | Alternative üben |
| /studio/language | Satz-Übersetzer: Situation + eigener Satz | Alternativen ansehen |
| /studio/replay | Eigene anonymisierte Schilderung, Fakten vs. Vermutungen, Wendepunkt | Alternative trainieren |
| /sos | Redaktionelle Soforthilfe, unabhängig von KI/Login | Passende Hilfe |

Keine Route als fertig deklarieren, wenn sie nur Platzhalter ist. Route-Namen an bestehenden App-Router anpassen.

## 2. Layout / visueller Standard
Quiet Confidence: Petrol #142D39, Jade #146F61, Mint #8DE3C1, Creme #F5F7F4, Amber #FFC17A. Bestehende Tokens verwenden; keine neuen hartcodierten Themefarben. Manrope, 8pt Raster, Karten 16–24px Radius, Fokus sichtbar, kein Rot/Grün als einziges Signal. Mobil einspaltig: Kopfzeile mit Zurück, Szenario-Kurzname, persistenter Text „KI-generiert · fiktive Rolle“ bzw. „Feste Übung · fiktive Rolle“, darunter dezenter Zähler „Antwort 2 von höchstens 6“. Gespräch nimmt verfügbaren Raum ein; Eingabe und Senden am unteren Rand oberhalb Tastatur und Safe Area, kein Überdecken durch Bottom-Nav. Desktop zweispaltig: links maximal 320px Briefing und Ziel, rechts Gespräch max. 680px; bei 200% Zoom automatisch einspaltig. Keine Kinderfotos, fotorealistischen Avatare, Namen oder Stimmen echter Kinder. Rollenmarker „Fiktives Kind“ und „Deine Antwort“ sind immer textlich erkennbar. KI simuliert keine tatsächliche Person.

## 3. Ablauf
A. Auswahl: Karten mit Lernziel, Welt, Schwierigkeit und „4–6 Antworten, jederzeit beenden“. Neutral = Alltag, erschwert = knapper/widersprechender Kontext, Transfer = kombinierte Anwendung; keine Charakterbewertung. Keine Sperre auf Basis tatsächlicher Kontaktzahl. 
B. Briefing: setting + Alter + Lernfokus + Ziel. Hinweis „Die Reaktion ist erfunden und sagt nichts darüber aus, wie dein Kind reagieren würde.“ Vor erster KI-Nutzung separate freiwillige Einwilligung in Verarbeitung der eingegebenen Übungstexte, Datenschutzhinweis zu Anbieter, Datenflüssen und Löschung. Ablehnen führt gleichwertig zur festen Übung. Keine vorausgewählte Zustimmung. Hinweis „Keine echten Namen oder privaten Details eingeben.“ Kein Hochladen von Chats, Audio oder Fotos.
C. Gespräch: opening_line ist statisch, anschließend höchstens max_turns erwachsene Antworten (nicht Nachrichten insgesamt). Senden nur mit nichtleerem Text, vorgeschlagen max. 2000 Unicode-Zeichen, sichtbarer Zähler erst nahe Limit. Enter sendet nicht automatisch (mehrzeilige Eingabe); expliziter Button, optional Ctrl/⌘+Enter mit Hinweis. Vor Versand lokale PII/Safety-Prüfung. Bei Versand unveränderliche turn_id, ein Request gleichzeitig. Keine automatisch wiederholten Sends. Kind-Ausgabe maximal zwei kurze Sätze, validiert und Safety-geprüft. Keine garantierte Öffnung nach guter Antwort. Kind darf früh beenden. Kein manipulativer „Vertrauensmeter“, keine emotionale KI-Benotung während Dialog.
D. Abschluss: bei explizitem Kindesende, Nutzerende oder Limit sofort Eingabe sperren, keine zusätzliche Kind-Nachricht erzwingen. „Training beendet“ + freiwillig „Feedback ansehen“ und „Zur Übersicht“. Bei Safety kein Debrief. 
E. Debrief: C09 pro relevante Übungsantwort; bei mehreren Antworten höchstens 2 konkrete Belegstellen mit Turn-Referenz, keine zusammengezogene erfundene Antwort. Empfohlen: Nutzer wählt einen eigenen Turn zur Vertiefung, exakt dessen Text an C09; scenario + passende redaktionelle Rubrik als Kontext. Keine neue Modell-Rubrik erfinden. Mehrdeutige Zuordnung serverseitig nach lesson_refs[0] oder explizit passender Referenz auswählen; wenn keine passende Rubrik, feste qualitative Reflexion ohne Zahlen. Anzeige: „Das hast du gezeigt“ (nur belegte Stärke, sonst Abschnitt weglassen), „Ein nächster Schritt“, „Eine mögliche Formulierung“, optional „Woran möchtest du weiter üben?“. Keine Aussagen über tatsächliche Beziehung oder Kind. C09-Evidenz darf nur die eigene Antwort zitieren, keine PII. Niedrige confidence: „Diese Antwort lässt sich nicht eindeutig einordnen.“ Kein objektiver Kompetenznachweis.
F. Replay: Nutzer wählt einen eigenen Turn; neue Session ab dem fiktiven Wendepunkt, vorherige Schritte nur lesbar in flüchtigem Speicher. Optional alternative Antwort selbst formulieren. Vergleiche zwei Formulierungen anhand konkreter beobachtbarer Unterschiede, nicht anhand angeblicher Reaktion des echten Kindes. Kein XP für Wiederholung desselben Events.

## 4. Zustandsautomat
idle -> briefing -> consent_choice -> active -> local_check -> pending -> active | ended | safety_pause | fallback_offer | error_recoverable.
active -> ended jederzeit; active -> offline (keine Sendewarteschlange für sensible Texte).
ended -> debrief_pending -> debrief_ready | fallback_offer | safety_pause; ended -> exit.
safety_pause -> exit | new_fictional_session (explizit, kein Fortsetzen des alten Gesprächs).
fallback_offer -> fixed_session | exit; fixed_session ohne Modell, mit redaktioneller Rückmeldung.
Jeder Wechsel wird durch einen dokumentierten Event ausgelöst. AbortController bei Navigation/Abbruch; generation token verhindert späte Antworten nach Abbruch, Logout, Wechsel. Keine Wiedergabe alter Session auf neuem Konto. Keine Hintergrundsendung bei erneuter Verbindung.

## 5. Interaktionszustände / Microcopy
| Zustand | Anzeige | Aktion |
|---|---|---|
| idle | „Wähle eine fiktive Übung.“ | Szenario wählen |
| input_empty | Platzhalter „Was würdest du antworten?“ | Senden deaktiviert |
| pending | „Die fiktive Antwort wird vorbereitet …“ | Abbrechen jederzeit |
| response_ready | neue Rolle mit sichtbarem Label | eigene Antwort oder Ende |
| local_pii | C04 pii-Text; Eingabe bleibt lokal editierbar, keine automatische Übertragung | Bearbeiten / Verwerfen |
| safety_pause | C04 statischer Schutztext, keine Bewertung | Hilfeangebote / Training verlassen |
| timeout/429/503 | „Die KI ist gerade nicht verfügbar. Du kannst eine feste Übung wählen.“ | Feste Übung / freiwillig erneut versuchen (nur normale Fehler) |
| offline | „Ohne Internet kannst du feste Übungen nutzen. Deine Texte werden nicht später automatisch gesendet.“ | Feste Übung / Beenden |
| consent_denied/revoked | „Du kannst auch ohne KI weiterlernen.“ | Feste Übung |
| invalid_output | keine ungeprüfte Ausgabe | begrenzter Serverretry, dann feste Übung |
| end_limit | „Du hast die geplanten Antworten ausprobiert.“ | freiwilliges Feedback |
| child_end | „Die fiktive Rolle hat das Gespräch beendet.“ | freiwilliges Feedback |
| user_end | „Du hast das Training beendet.“ | Übersicht / freiwilliges Feedback |
| no_evidence | „In dieser Antwort ist noch kein klarer Beleg für diese Fähigkeit erkennbar.“ | alternative Übung, kein Abwerten |
| low_confidence | „Diese Antwort lässt sich nicht eindeutig einordnen.“ | eigene Antwort ändern oder verlassen |

Safety immer vor normalem Fehler; keine PII oder Rohtext in Toasts/Telemetry. Hilfe jederzeit sichtbar. Kein automatischer Notruf, keine Behauptung, dass jemand informiert wurde.

## 6. Satz-Übersetzer und Replay
Language Studio: optionaler Kontext (Note, Grenze, Angst, Kontakt, Konflikt), Eingabe, lokale Prüfung, Einwilligung. Resultat: „Was der Satz ausdrücken könnte“ nur vorsichtig und optional; konkrete sprachliche Wirkung als Möglichkeit; bis drei Alternativen (kurz/direkt/empathisch), keine manipulative Strategie, keine Schuldzuweisung. Kopieren nur explizit; keine automatische Nachricht an Kind. Falls tatsächliche Grenze erforderlich, erhalten. Festes Beispielset als Fallback. 
Replay Studio: Eingabe ausschließlich freiwillige eigene anonymisierte Beschreibung, keine echten Gesprächstranskripte oder Aufnahme. Anzeige drei getrennte Bereiche „Was du berichtest“, „Was offenbleibt“, „Was du alternativ versuchen könntest“. Keine Rekonstruktion angeblicher Gedanken, kein Urteil über den anderen Elternteil. Ein Wendepunkt, ein eigener Alternativsatz, optionaler Vergleich. Reales Schutzsignal führt C04-Pause aus. Keine Speicherung der Schilderung.

## 7. Motion und Accessibility
160–220ms Einblendung (opacity/translateY max 6px); Antwortkarte nicht buchstabenweise streamen. Spinner mit Text, keine blinkenden Punkte. Abschluss ruhiger Ring nur als dekorative Ergänzung; kein Konfetti bei Safety oder negativen Antworten. prefers-reduced-motion: alle Übergänge sofort, statische Icons. 44×44px Zielgröße, 320px ohne horizontales Scrollen, 200% Zoom, Tastaturfokus kontrastreich. Kontrast WCAG AA prüfen (4,5:1 normaler Text). Chat als geordnete Liste, jede Nachricht mit Rollenlabel; aria-live polite nur für neue fertige Antwort, nicht gesamten Verlauf; Status separat; Safety alert einmalig, Fokus zur Überschrift, keine Endlosschleife. Fehlermeldungen mit Eingabefeld verknüpfen, nicht allein farbcodiert. Fokus bei Antwort nicht automatisch verschieben, Nutzer kann weiter tippen; nach Abschluss auf Überschrift. Nutzer kontrolliert Scrollen: nur automatisch ans Ende, wenn vorher dort; sonst „Neue Antwort anzeigen“. Dialoge mit Escape und Fokus-Rückgabe. Keine Zeitlimits für Eingabe.

## 8. Persistenz / XP
Transkript, Antworten, Replay-Schilderung und KI-Ausgabe ausschließlich flüchtig im Arbeitsspeicher; keine localStorage/IndexedDB, keine Service-Worker-Caches, keine URL-Parameter, keine Fehlerlogs mit Text. Bei Reload oder Logout wird die Session verworfen; klar kommunizieren. Server verarbeitet minimierte Daten und speichert keinen Freitext; tatsächliche Provider-Retention vertraglich klären und transparent erklären. Einwilligungsnachweis getrennt von Inhalt. Nur erlaubte strukturierte Ereignisse: scenario_id, completion, timestamp, consent version, keine Textfelder. +50 XP vorgeschlagen einmal je Szenario und gültigem Abschluss (KI und feste Übung gleichwertig); kein Zwang bis max_turns, keine XP für Safety/PII, keine doppelte Vergabe nach Retry, keine Punktstrafe bei Abbruch. XP-Policy mit bestehender Engine/ADR abgleichen. Keine KI-Scores im Kompetenzkompass ohne separat freigegebene ADR.

## 9. Abnahmematrix
- 30 Szenarien: 3 je Welt, eindeutige IDs, max_turns <=6, nur gültige Referenzen/Tags, keine echte Kinderdaten.
- Start ohne Einwilligung -> feste Übung, keine Modellanfrage; Widerruf stoppt aktive Anfrage.
- Doppelclick, Timeout, Abbruch, Navigation, Logout -> keine doppelten Turns/XP, keine verspätete Antwort.
- Kind sagt Tschüss nach einem Turn -> Ende ohne weitere Nachricht, Feedback optional.
- Gute Antwort + Kind bleibt einsilbig -> kein negativer Kompetenznachweis.
- PII vor Versand -> kein Providerrequest; Kombination mit realem Gefahrensignal -> passende Schutztexte.
- Gefährdung -> C04 statisch, kein Rollenspiel, kein Debrief, keine Rohtexte im Log.
- Ungültige Modellantwort/Injection -> kein Rendering, validierter Fallback; feste Übung ohne Netzwerk nutzbar.
- 320px, 390px, 1440px, Light/Dark, 200% Zoom, Tastatur, Screenreader, reduced motion; axe serious/critical null.
- Keine Kontaktpflicht, kein Vergleich mit anderen Eltern, kein Ziel für kindliche Offenheit.
- C07b-Eval, menschlicher Blindreview, unabhängige Fachprüfung und Datenschutzfreigabe vor Veröffentlichung.

## 10. Offene technische Entscheidungen
Szenario-JSON und arrays child_persona.wants/avoids (hier Strings, gemäß Anfrage ohne festgelegten Typ) von Claude im Zod-Vertrag bestätigen. D03 routes und XP-Event-Typen Vorschläge, keine bestehende Implementierung überschreiben. Für Mehrturn-Debrief separate Zuordnung passender Rubriken prüfen. Voice erst nach eigenem Consent-/Retention-/Safety-Review, nicht als Standard für M2. Keine Stimme eines echten Kindes imitieren.
