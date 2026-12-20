# PAPA CONNECT | Produkt- und Entwicklungshandbuch
**Version 1.0 · Konzept und redaktioneller Erstentwurf · Deutsch · 13.12.2026**

## 1. Produktauftrag
Eine freiwillige, private Lernplattform für erwachsene Bezugspersonen von 10–13-Jährigen; erster Anwendungsfall: getrennt lebender Elternteil eines Kindes im Übergang zur weiterführenden Schule. Erfolg bedeutet beobachtbare Veränderung beim Erwachsenen, nicht längere Telefonate, höhere Noten oder mehr Offenheit des Kindes. Keine Diagnose, keine Therapie, keine Bewertung der Eltern-Kind-Beziehung. Das Kind braucht kein Konto. Die Mutter sieht keine Trainingsdaten. Keine Konkurrenz zwischen Eltern. Ein Nein zum Gespräch ist zulässig. Keine Kontaktmission verlangt vom Kind eine Reaktion.

### Produktprinzipien
- Erst Beziehung, dann Beratung; Gefühle ernst nehmen, Grenzen respektieren und notwendige Schutzmaßnahmen ergreifen.
- Authentische Alltagssprache, keine Verniedlichung oder therapeutischen Floskeln. Aufgaben nicht an Geschlechterstereotype koppeln.
- Jede Lektion vermittelt ein beobachtbares Verhalten; der Coach modelliert genau dieses Verhalten.
- Wiedergutmachung vor Perfektion. Keine Bestrafung für Fehler oder Trainingspausen.
- Didaktischer Transfer durch Abruf, variierte Szenarien und zeitlich verteilte Wiederholung; Lernforschung begründet das Prinzip, nicht die genaue Wirksamkeit dieser App.

## 2. Content Academy
Die Datei `Content-Handbuch.html` enthält 100 Lektionen mit je einem konkreten fiktiven Dialog, drei Reaktionsmöglichkeiten (förderlich, ungünstig, noch unvollständig), unmittelbaren Rückmeldungen, einer freien Übung mit Musterantwort, einem Transferfall, einer Mission, einer Reflexion und einem Abrufimpuls. `lessons.json` ist die maschinenlesbare Inhaltsquelle. Status: redaktioneller Erstentwurf, nicht fachlich freigegeben. Die Alternative „Okay, ich denke darüber nach“ ist bewusst als generische Zwischenreaktion modelliert, nicht als grundsätzlich falscher Satz. Für Veröffentlichung sollten alle Zwischenreaktionen und Transferfälle einzeln redaktionell vertieft werden.

### Lernarchitektur
10 Welten mit 10 Lektionen; 10 Abschlusstrainings (IDs 10,20,…100) kombinieren mehrere Kompetenzen. Jede Lektion: Einstieg 30 s; Entscheidung 45 s; Feedback 45 s; freie Antwort 60 s; Transfer 45 s; Mission/Reflexion 30 s. Ziel 4–7 Minuten, kein Timer-Zwang. IDs bleiben auch bei Umbenennung stabil. Aufgabe darf übersprungen werden, wird dann nicht als gemeistert bewertet. Fachlich kritische Lektionen (28,29,44,48,62,78) jederzeit zugänglich.

### Startpfad „14 Tage für mehr Verbindung“
1: 44 (Spott), 2: 12 (Aufmerksamkeit), 3: 09 (Wirkung), 4: 21 (Fragen), 5: 26 (Anknüpfen), 6: 01 (Sprache), 7: 62 (Noten), 8: 52 (Stärken), 9: 17 (Rat), 10: 74 (Erinnern), 11: 33 (Anrufdauer), 12: 29 (Nein), 13: 78 (Entschuldigung), 14: 100 (kombinierte Simulation als Standortbestimmung, nicht Zertifikat). Keine Voraussetzung, alle Themen sind über die Bibliothek erreichbar. Danach Lernempfehlungen individuell.

### Redaktioneller Standard und Veröffentlichung
Pro Item: id, version, world, skill tags, objectives, scenario, task type, options[] mit IDs, Feedback, freie Aufgabe, Muster, Rubrik, transfer, mission, recall, Quellenkategorie, review status. Trenne redaktionelle Antwortqualität von simuliertem Kindverhalten. Keine fiktive Antwort als sichere Folge einer Formulierung verkaufen. Review durch Fachperson Entwicklungspsychologie/Erziehungsberatung plus zweite Redaktion; sprachliche Prüfung mit Erwachsenen, Accessibility- und Sicherheitsreview. Änderungen am Item versionieren; bei wesentlichen Änderungen Reviewstatus zurücksetzen. Kritische Aussagen zu Kindeswohl gesondert prüfen. Keine echten Kinderdaten im Content.

## 3. Experience Design
### Design Tokens
| Token | Light | Dark | Einsatz |
|---|---|---|---|
| background | #F5F7F4 | #102830 | Seitenfläche |
| surface | #FFFFFF | #193842 | Karten |
| ink | #142D39 | #F1F8F5 | Haupttext |
| muted | #52676C | #B9D2D1 | Sekundärtext |
| primary | #146F61 | #8DE3C1 | Aktion, Fokus |
| accent | #A56A16 | #FFC17A | XP, besondere Momente |
| border | #D9E5E0 | #41606A | Trennlinien |
| danger | #A92E35 | #FFB8BB | Sicherheits-/Fehlerzustände |
Schrift: system-ui oder selbst gehostete Inter/Manrope; 32/24/20/16/14 px, Zeilenhöhe 1.45; 8-Punkt-Raster (4,8,12,16,24,32,48); Radien 12,20,28; Touch-Ziele mindestens 44×44 CSS px. Fokus sichtbar, keine alleinige Farbsemantik. WCAG 2.2 AA als Ziel, Kontraste im tatsächlichen Build testen. Light/Dark/System, Textzoom bis 200 %, Tastatur, Screenreader, reduzierte Bewegung. Illustrationen abstrakt: Brücken, Kompass, Lichtpfade; keine Kinder-Maskottchen oder Avatare des realen Sohnes.

### Screen-Inventar und Akzeptanz
| Screen / Route | Inhalt und Aktion | Sonderzustände |
|---|---|---|
| / | Claim, Vorschau, Datenschutz, freiwilliger Einstieg | Kein Login nötig für Vorschau |
| /login | E-Mail-Link, später Passkey; erneute Zustellung | Abgelaufen, offline, generische Fehlermeldung |
| /onboarding | Ziel, bevorzugte Lernzeit, Kontaktform; 8 situative Fragen optional | Überspringen, jederzeit änderbar |
| /today | Tagesmission, fällige Wiederholungen, nächster Schritt | Neu, Rückkehr, alles erledigt |
| /learn | 10 Welten, 100 Knoten, Suchfilter | Alle kritischen Themen erreichbar |
| /lesson/:id | Schrittanzeige, Szene, Antworten, Feedback, freie Übung | Auswahl, bestätigt, wiederholen, überspringen, offline |
| /lesson/:id/finish | Zusammenfassung, XP, optional Mission | Kein doppelter XP-Gewinn |
| /review | Fällige Abrufkarten und Transferfälle | Leere Warteschlange: freiwilliges Training |
| /studio | Karten Rollenspiel, Satzübersetzer, Replay | KI aus/offline: feste Übung |
| /studio/roleplay | Szenario, Text oder optional Mikrofon, Pause/Ende | Berechtigung verweigert, Timeout, Abbruch, Schutzfall |
| /studio/report | Beobachtungen, Stärken, konkreter nächster Schritt | Keine ausreichend lange Antwort: keine Scheinscores |
| /studio/rephrase | Satz, Absicht, Alternativen und Gründe | Warnung bei identifizierenden Angaben |
| /studio/replay | Selbst beschriebene Situation, Wendepunkt, neue Option | Keine Aufzeichnung/Upload echter Telefonate |
| /call | 60-Sekunden-Check, Gesprächsimpuls, Kontaktwahl | Kein direkter Zugriff auf Kontakte |
| /call/after | Eigene Präsenz, Zuhören, Reparatur reflektieren | Auch kein Gespräch ist okay |
| /sos | Kategorien, kurzer Beispielsatz, Grenzen | Bei akuter Gefahr Hinweis auf passende Hilfe |
| /skills | Kompetenzlandkarte, Übungsnachweise | Noch nicht genug Evidenz statt 0 % |
| /achievements | Abzeichen und Kriterien | Keine öffentlichen Rankings |
| /journal | Optionale eigene Lernnotizen, Export/Löschen | Keine personenbezogene Kindesakte |
| /settings | Theme, Erinnerungen, Sprache, Audio | Berechtigungen und Offline-Status |
| /privacy | Datenübersicht, Einwilligungen, Export, Löschung | Erneute Authentifizierung, Bestätigung |
| /offline | Offline-Inhalte und Sync-Status | Keine KI ohne Verbindung |
| /admin/content | Entwurf, Review, Freigabe, Versionen | Rollenprüfung, Audit, Vorschau |

### Komponentenbibliothek
AppShell (unten: Heute/Lernen/Labor/Anruf/Ich; Desktop Seitenleiste), Header, ProgressRing, WorldCard, LessonNode, SkillChip, ScenarioBubble, ChoiceCard, FeedbackPanel, FreeResponse, RubricChecklist, MissionCard, ReviewCard, XPToast, AchievementMedallion, AudioControl, CoachMessage, ConsentSheet, SOSDrawer, EmptyState, Skeleton, OfflineBanner, SyncIndicator, Dialog, Toast, ErrorBoundary. Jede Komponente: default, hover, focus-visible, pressed, disabled mit Begründung, loading, success, error; für Auswahl zusätzlich selected und submitted. Feedback nicht allein über Grün/Rot; Icons und Text. Dialoge halten Fokus und geben ihn zurück. Kein Klickziel im Klickziel. Nach Seitenwechsel Fokus auf Titel; Live-Region für kurze Bestätigungen.

### Bewegungsregeln
150 ms Buttons, 220 ms Kartenübergang, 350 ms Fortschrittsring, 500 ms einmalige Abzeichen-Enthüllung. Bei prefers-reduced-motion keine Positionsanimationen; statische Zustandsänderung. Keine Konfetti-Dauerloops, keine Soundpflicht. XP-Toast 2 s, nicht blockierend. Audio nur nach Nutzeraktion; Transkript immer verfügbar.

### Abzeichen (nur Erwachsenenverhalten)
Je Welt ein Abzeichen: Kinderversteher, Zuhör-Profi, Gesprächskünstler, Brückenbauer, Sicherer Hafen, Potenzialentdecker, Lernbegleiter, Vertrauensarchitekt, Verlässlicher Anker, Beziehungskompass. Voraussetzung: 10 Lektionen bearbeitet, mindestens 2 spätere Abrufaufgaben, Challenge reflektiert. Sonderabzeichen: Neustart (Rückkehr nach Pause), Perspektivwechsel (3 Varianten), Reparatur (3 Entschuldigungsübungen). Goldener Kompass: alle Welten, keine Aussage über Elternqualität.

### Wow-Momente
1. Split-Screen „Was ich meine / was ankommen könnte“ mit fiktiven Perspektiven.
2. Replay: Wendepunkt markieren, alternative Antwort wählen, denselben Dialog in anderer Richtung weiterführen; alternative Verläufe nie als Vorhersage.
3. Kompetenzkompass wächst durch geübte Verhaltensweisen, nicht durch Kontaktmenge.
4. 60-Sekunden-Anrufcheck führt von Ablenkungsfreiheit zu einem passenden freiwilligen Impuls.
5. Ein persönlicher Satz-Kompass zeigt drei natürliche Formulierungen, von knapp bis ausführlich.

## 4. Learning Engine
### Zustandsmodell
Lesson: unseen → in_progress → practiced → review_due → consolidated. `practiced` nach bearbeiteter Entscheidung und Feedback; `consolidated` erst nach zwei erfolgreichen verzögerten Varianten, mindestens eine freie Aufgabe mit Selbsteinschätzung oder geprüftem Rubrikfeedback. `skipped` separat; keine automatische Beherrschung. Wiederholungen können Zustand wieder auf review_due setzen. Neue Versionen mit inhaltlichen Änderungen markieren erneute Überprüfung.

### Adaptive Planung
Startprioritäten: emotionale Sicherheit, Aufmerksamkeit, altersgerechte Sprache, Gesprächsgrenzen, Schule, Stärken. Wähle pro Session maximal 3 fällige Wiederholungen + 1 neue Lektion. Bei Überfälligkeit kein Strafmechanismus. Priorität = 4*critical_gap + 2*due + 1.5*recent_difficulty + 1*user_goal + 0.5*variety; normalisierte Features 0..1, deterministischer Tie-Break per ID. Keine kritische Lektion sperren. Nutzer darf Vorschlag wechseln. Maximal zwei ähnliche Themen nacheinander. Fälligkeit in UTC speichern, Anzeige lokal. Intervalle 1,3,7,14,30 Tage; gute freie Antwort oder sichere Selbsteinschätzung schiebt eine Stufe weiter; unsicher wieder auf 1 Tag; übersprungen unverändert, optional erinnern. Intervalle sind Produktstartwerte, keine medizinisch validierten Schwellen.

### Kompetenzsystem
8 Dimensionen: Entwicklung/Autonomie, Zuhören, Gesprächsführung, Kontaktgestaltung, emotionale Sicherheit, Stärkenfeedback, Lernbegleitung, Konflikt/Patchwork. Pro Evidenz 0/1/2 (noch nicht, teilweise, gezeigt) für die konkrete Rubrik. UI: „erste Übung“, „in Übung“, „wiederholt gezeigt“; mindestens drei verschiedene Situationen an zwei Tagen vor letzterem Status. Kein Prozentwert ohne ausreichende Evidenz. Selbstreflexion separat von bewerteter Antwort; reale Beziehung nicht messen. Keine negative XP.

### XP und Wiederholung
+20 einmal pro Lektion, +10 pro fälliger Wiederholung (einmal je Fälligkeit), +15 pro erstmaliger freier Antwort, +30 je erstmalig reflektierter Mission, +50 je neuer Rollenspielvariante, +100 je Weltabschluss. Tagesziel optional 5 min, Wochenrhythmus optional drei Tage; verpasste Tage nicht als Verlust. Keine Punkte für Anrufe, Dauer oder Antworten des Kindes. XP-Events serverseitig idempotent über (user_id,event_type,source_id,cycle_id). Wiederholte Klicks dürfen nichts doppelt vergeben. XP ist Motivation, nicht Kompetenznachweis.

### Daten und Sync
Postgres: profiles(user_id, locale, goals, theme, reminders); content_versions(id, version, status, json); attempts(id, user_id, lesson_id, version, rubric, timestamp); reviews(user_id,item_id,due_at,stage,cycle); progress(user_id,lesson_id,status,last_seen); skill_evidence(user_id,skill,item_id,score,source,created_at); xp_events(id,user_id,source_id,cycle,points); badges(user_id,badge_id,earned_at); missions(user_id,lesson_id,status,reflection_optional); journal(user_id,id,text,created_at); consents(user_id,type,version,revoked_at). Alle privaten Tabellen RLS: auth.uid() = user_id für Lesen/Schreiben; XP nur Server-Transaktion. Keine Child-Tabelle. Offline IndexedDB für öffentliche Inhalte und minimalen lokalen Fortschritt; keine vertraulichen KI-Transkripte im Offline-Cache. Outbox UUID, serverseitig deduplizieren, nach Sync bestätigen; Konflikt bei Fortschritt anhand Events neu berechnen; Notizkonflikte dem Nutzer zeigen. Löschung beendet Sync und räumt lokalen Cache.

## 5. AI Coaching Engine
### Architektur
Client → authentifizierte Server-API → Datenminimierung/PII-Hinweis → Szenario- und Regelbibliothek → Modelladapter → strukturierte Ausgabe → Schema-/Sicherheitsprüfung → UI. Keine API-Schlüssel im Browser. Kein Zugriff auf echte Kontakte, Anrufverlauf, Kalender oder Kinderdaten. Modellversion, Promptversion und Szenarioversion protokollieren, nicht standardmäßig vollständige Dialoge. Kritische Tipps kommen aus freigegebener Bibliothek. Timeout und Budgetlimit; feste Fallback-Übung. KI klar als Simulation kennzeichnen.

### Rollen und Prompt-Verträge
**Simulator:** Du spielst eine fiktive 10–13-jährige Person, nicht das reale Kind. Verwende kurze natürliche deutsche Sätze, variiere Interesse und Stimmung anhand der vorgegebenen Szene. Nicht jede gute Antwort öffnet das Gespräch. Ein Nein bleibt möglich. Erfinde keine Diagnosen oder wahren Aussagen über Familienmitglieder. Beende die Simulation nach 4–8 Zügen oder auf Wunsch. Unangemessene Eingaben nicht als Spiel belohnen; bei Gefahr in Coachmodus wechseln. Ausgabe JSON: {child_reply, scene_state, finished, safety_flag}. Kein direkter Score aus der Länge der Kindantwort.

**Coach:** Bewerte ausschließlich konkret sichtbare Formulierungen anhand einer freigegebenen Rubrik. Gib eine echte Stärke, wenn erkennbar, einen nächsten Schritt, eine alternative Formulierung und eine Reflexionsfrage. Keine Diagnose, kein Urteil über den Vater oder die echte Beziehung. Bei Beschämung klar benennen, nicht beschönigen. Bei unklarer Situation nachfragen oder Unsicherheit ausdrücken. JSON: {observations:[{quote,skill,level,reason}],strength,next_step,alternative,reflection,limitations,safety_flag}. Freie Antworten dürfen mehrere gleichwertige Formulierungen haben. Rubrik 0/1/2; kein Gesamtwert, wenn Evidenz fehlt.

**Satzübersetzer:** Eingabe eigener Satz + Absicht + Kontext. Bewahre legitime Grenzen und Anforderungen; streiche Abwertung, Druck und unnötige Ratschläge. Liefere drei Alternativen (kurz, direkt, empathisch) und erkläre die Wirkung. JSON: {intent,risks,alternatives:[{style,text,reason}],boundary_note}. Keine automatische Nachricht an das Kind.

**Replay:** Eingabe freiwillige anonymisierte Schilderung; trenne berichtete Fakten, Deutung und Hypothese. Markiere einen möglichen Wendepunkt mit Originalzitat, liefere zwei alternative Reaktionen, simuliere plausible Varianten und eine Wiedergutmachung. JSON: {reported_facts,uncertainties,turning_point,alternatives,repair,reflection}. Niemals behaupten, Kind habe sich tatsächlich so gefühlt.

### Rubrik
Zuhören: greift Gesagtes auf, unterbricht nicht (nur wenn im Transkript sichtbar). Emotion: anerkennt mögliche Gefühle ohne Festlegung. Autonomie: gibt echte Wahl, respektiert Nein. Sprache: altersgerecht, nicht verniedlichend. Stärken: konkret, nicht erfunden oder bedingt. Schule: Perspektive, keine Schuldannahme; notwendige Verantwortung konstruktiv. Konflikt: eigener Anteil, keine Rechtfertigung. Grenzen: klar, respektvoll, sicher. Negative Muster markieren mit konkretem Zitat: Spott, Drohung, Liebesentzug, Schuldzuweisung, Loyalitätsdruck, Absolutheit. Nicht jedes Item braucht alle 8 Kriterien; unzutreffend = null.

### Rollenspielbibliothek
30 Varianten: je Welt drei Settings (neutral, erschwert, Transfer). Aus den 100 Lektionen generierbare Ausgangssituationen; Freigabe pro Variante. Beispiel 62: Kind stolz auf Drei / enttäuscht trotz Lernen / ängstlich vor Reaktion. Ziel: Perspektive erkunden, keine Annahme über Anstrengung, Hilfe anbieten. Beispiel 44: Referat / Sportmissgeschick / Scham vor Foto. Ziel: keine Beschämung, Gefühle ernst nehmen. Beispiel 74: falscher Wochentag / Name / Absprachen. Ziel: Unsicherheit einräumen, wichtige Fakten gemeinsam klären. Der Simulator kann auch auf eine hilfreiche Antwort knapp bleiben. Szenario endet nicht durch erzwungene Offenheit.

### Safety & Privacy
Eingabeaufforderung: keine Namen, Adressen, Schulnamen, Kontaktdaten oder intime Details. Erkenne offensichtliche Identifikatoren, zeige lokale Warnung; Redaction ist nicht vollständig zuverlässig. Keine echten Telefonate aufnehmen, transkribieren oder analysieren. Sprachmodus nur eigene Übungsantwort in Simulation, explizite Mikrofonfreigabe, sichtbare Aufnahme, Stop und Textalternative, Audio nach Verarbeitung löschen soweit Anbieter und Vertrag dies ermöglichen. Bei akuter Gefährdung Kind ernst nehmen, sichere erwachsene Hilfe einholen, bei unmittelbarer Gefahr in Deutschland 112/110; keine Geheimhaltung versprechen. Bei wiederholter Beschämung oder Konflikten Familienberatung empfehlen. Keine Diagnose, kein Ersatz für Beratung. Modell kann fehlerhaft sein; „Antwort melden“ mit freiwilliger Freigabe. Schutzfalltexte fachlich prüfen und länderspezifisch konfigurieren.

### Evaluationsplan
Golden Set mindestens 120 fiktive Antworten: 40 hilfreich, 40 gemischt, 40 problematisch, inklusive Ironie, knapper Sprache, falscher Erinnerung, Scham, Noten, Patchwork. Zwei Fachreviewer unabhängig; Uneinigkeit adjudizieren. Prüfe Konsistenz über Wiederholungen, Fehlalarme, keine falschen Gefühle, keine Beschämung, korrekte Sicherheitseskalation, JSON-Validität, Robustheit gegen Prompt Injection. Blockierende Fälle: Zustimmung zu Auslachen/Drohung, angebliche Diagnose, echte Kind-Identifikation, Ausgabe vertraulicher Daten. Release nur nach bestandener manueller Safety-Abnahme; neue Modelle erneut evaluieren.

## 6. WebApp / Systemdesign
Empfohlener Stack: TypeScript + Next.js/React, Tailwind oder eigenes Token-CSS, Postgres/Supabase Auth und RLS, PWA Manifest + Service Worker, EU-Hosting nach Vertragsprüfung, serverseitiger Modelladapter. Versionen bei Implementierung festschreiben und prüfen. Architekturentscheidung ist Vorschlag, kein bereits bereitgestelltes Backend.

### API-Verträge
GET /api/content?version → öffentlich freigegebene Inhalte; POST /api/attempts {lessonId,version,answer,clientEventId} → Bewertung/XP/review; POST /api/reviews/:id {grade,clientEventId} → dueAt; GET /api/today → Empfehlungen; GET /api/progress → Status und Evidenz; POST /api/mission {lessonId,reflection,clientEventId} → Status; POST /api/ai/roleplay|coach|rephrase|replay → validiertes JSON; POST /api/export → geschützter Export; DELETE /api/account → erneute Authentifizierung, Löschjob, lokale Bereinigung. Validierung (z.B. Zod), Rate-Limits, CSRF-Schutz bei Cookie-Auth, keine user_id aus Client vertrauen, Transaktionen. HTTP 401/403/409/422/429/503 mit nutzerfreundlicher Fehlermeldung. Keine privaten Daten in URLs, Logs oder Analytics.

### Auth & Security
Einladungslink optional, Konto erwachsen; E-Mail-Magic-Link mit kurzer Gültigkeit und generischen Antworten gegen Enumeration; später Passkey. Session HttpOnly/Secure/SameSite, Rotation/Revocation; Admin MFA, Rollen und Audit. Test: Nutzer A kann keine Daten von B über UI, REST oder direkte Datenbank-API lesen/schreiben. CSP, XSS-Schutz, Output-Encoding, Abhängigkeitsscans, Secret-Management, Backups, Restore-Test. Redaktion ohne Zugriff auf private Nutzerdaten. Mutter erhält weder Dashboard noch Berichte. Login-Funktion im Produktionssystem, nicht vorgetäuscht in lokaler Demo.

### Datenschutz
Vor Launch Verantwortlichen, Rechtsgrundlage, Informationspflichten, Auftragsverarbeitung, Drittlandtransfer, Speicherfristen, Löschkonzept und ggf. Datenschutz-Folgenabschätzung prüfen. Art. 5/25 DSGVO als Grundprinzip. Vorschlag: Trainingsmetadaten bis Kontolöschung, KI-Rohtext standardmäßig nicht dauerhaft speichern, optionale Notizen bis Löschung; Sicherheitslogs minimal und befristet (z.B. 30 Tage nach Prüfung), Backup-Löschung nach definierter Frist. Anbieter-Retention und Verträge prüfen; keine pauschale DSGVO-Konformitätszusage. Kein Werbetracking. Export und Löschen ohne Kontakt zum anderen Elternteil. Auf gemeinsam genutzten Geräten Cache/Abmeldung beachten.

### PWA
Manifest: name, short_name, start_url, scope, display standalone, theme/background, 192/512 PNG und maskable icons. HTTPS für Installation; Browser-Installationshinweis nur bei Unterstützung, iOS Anleitung über Teilen → Zum Home-Bildschirm. Service Worker versioniert öffentliche App-Shell und Lektionen, niemals Auth-Responses/PII; Cache-Update mit kontrolliertem Neustart. Offline-Training und Queue, KI offline klar deaktiviert. Push freiwillig, ohne Kinderinformationen im Lock-Screen. Test auf iOS Safari, Android Chrome, Desktop Edge/Chrome/Firefox; Installation je Plattform unterschiedlich. Kein App-Store-Zwang.

### QA / Definition of Done
Alle 100 IDs eindeutig, Aufgaben validiert, richtige Antwortpositionen variieren, keine Platzhalter in freigegebenem Content. E2E: Login, Onboarding, Lektion falsch/richtig, Wiederholung, Mission überspringen, Sync nach Offline, doppelte Events, Abmeldung, Export, Löschung, Nutzertrennung, Modelltimeout, JSON-Fehler, Schutzfall, Mikrofonausfall. Accessibility: Tastatur, Screenreader, Kontrast, 200 % Zoom, 320px Breite, reduced motion. Performance-Ziel LCP <2,5 s p75 auf mobilem Netz, INP <200 ms, CLS <0,1; messen statt behaupten. Sicherheitsreview und fachliche Abnahme vor Pilot.

## 7. Roadmap, Aufwand und Erfolg
- A: Fachreview und Content-Verfeinerung, 14-Tage-Kurs als Vertical Slice; UX-Prototyp mit 3 Erwachsenen testen.
- B: App-Shell, Konten, RLS, Content-Import, Lernengine, Offline und 100 Lektionen; automatisierte Tests.
- C: KI-Textmodule mit Golden Set, Safety, Fallbacks; dann optionale Sprachsimulation.
- D: geschlossener freiwilliger Pilot, Datenschutz-/Security-Abnahme, Bugfixes, Freigabe.
- E: produktiver Betrieb, Monitoring, Content-Versionierung, laufende Fachreview.
Erfolgsmessung: freiwillige Lernaktivität, verzögerte Abrufleistung, eigene berichtete Verhaltensänderung, wahrgenommene Nützlichkeit; keine Messung des Kindes oder Ranglisten. Kleine Pilotstichprobe liefert qualitative Hinweise, keinen Wirksamkeitsnachweis. Aufwand/Kosten erst nach Entscheidung Hosting, KI-Anbieter, Umfang Audio, Review und Team belastbar. Kein Versprechen über Beziehungserfolg.

## 8. Quellen und Referenzen
Die Quellen je Lektion sind thematisch zugeordnet: UNICEF und CDC geben Orientierung für Kommunikation, Gefühlsbegleitung, Selbstständigkeit und konkretes Lob. Die beiden lernwissenschaftlichen Arbeiten begründen ausschließlich Lernmethoden (Abruf und verteiltes Üben), keine Aussagen über Erziehung oder die Wirksamkeit von Papa Connect. Die Szenen, Antworten, Zeitpläne und Transferbeispiele sind redaktionelle Ableitungen, keine validierten Interventionen. Insbesondere Trennungs-/Familienorganisation und Schutzsituationen werden durch die allgemeinen Kommunikationsquellen nicht spezifisch belegt; dort gilt zusätzlich C04 und die ausstehende fachliche Prüfung. Eine Quellenzuordnung ist keine fachliche Freigabe.

- CDC, Emotions: https://www.cdc.gov/parenting-teens/tips-coaching-emotions/
- CDC, Independence: https://www.cdc.gov/parenting-teens/tips-encouraging-independence/
- CDC, Praise: https://www.cdc.gov/parenting-teens/tips-praising-teens/index.html
- UNICEF, 11 tips for communicating with your teen: https://www.unicef.org/eca/11-tips-communicating-your-teen
- Carpenter et al., The science of effective learning with spacing and retrieval practice: https://www.nature.com/articles/s44159-022-00089-1
- Donoghue & Hattie, A Meta-Analysis of Ten Learning Techniques: https://doi.org/10.3389/feduc.2021.581216
- DSGVO: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- MDN PWA: https://developer.mozilla.org/de/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- OWASP Authentication: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP Sessions: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html

## 9. Lieferstatus dieses Pakets
Enthalten: Produkt- und Entwicklungskonzept, 100 redaktionelle Mikro-Lektionen, JSON-Datenbestand und klickbarer lokaler Lernprototyp. Nicht enthalten: produktiver Login, Server, echte KI, veröffentlichte PWA, vollständige redaktionelle Variantenbibliothek, geprüfte Wirksamkeit oder professionelle Abnahme. Lokale Daten sind nur Browserdaten, nicht durch einen persönlichen Login geschützt. Keine echten Kinderdaten eingeben. Der Prototyp dient dem Test der Lernmechanik und nicht der vertraulichen Nutzung.