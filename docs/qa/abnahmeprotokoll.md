# Test- und Abnahmeprotokoll

Fortlaufendes Protokoll aller Prüfungen. Jeder Eintrag nennt Stand, Befehl und tatsächliches Ergebnis. „Nicht geprüft“ wird ausdrücklich so benannt.

## Testumfang (Stand PR #22)
| Ebene | Werkzeug | Umfang |
|---|---|---|
| Content | `npm run content:validate` (Zod) | 100 Lektionen (alle v2), Welten, UI-Texte, Sicherheitstexte C04; Qualitätsreport mit Blockern und Hinweisen (u. a. Längensignal, einsätzige Feedbacks) |
| Unit | Vitest | Engine (Zustände, Intervalle, XP, Planung), Kompass, Sync/Outbox, Wire-Whitelist, Datenschutz-Erkennung (inkl. Geburtsdatum), C04-Vertrag (Notrufe, Kontaktverweise, Vorrang Kinderschutz), Brand-Synchronität, Content-Verträge |
| Datenbank | `supabase/tests/rls_and_sync.sql` gegen das echte Projekt | RLS-Isolation, anon gesperrt, idempotenter Sync, serverseitige XP, Fälligkeit, Freitext-Abweisung, Kontolöschung nur nach frischer Anmeldung |
| E2E | Playwright, 390 px (Pixel 7) und 1440 px | Lernflow, XP-Idempotenz, Wiederholung (Uhr gesteuert), Onboarding, Kompass, Hilfe/Notruf ohne Konto, Manifest und Icons, Konto-Flüsse gegen gemockte Supabase-API, Login-Validierung |
| Barrierefreiheit | axe-core (WCAG 2.2 AA), light/dark | 12 Routen (inkl. /sos, kritische Lektion 48) + Feedback-Schritt; 320 px ohne horizontales Scrollen |
| Build-Modi | ohne / mit `NEXT_PUBLIC_SUPABASE_*` | CI ohne Konfiguration, lokal zusätzlich mit |

## Protokoll
| Datum | Stand | Prüfung | Ergebnis |
|---|---|---|---|
| 13.12.2026 | PR #2 (M0) | lint, typecheck, content, unit 31, build, E2E 60 | alles bestanden; CI grün |
| 13.12.2026 | PR #4 (Schema) | DB-Abnahmetest | ALL TESTS PASSED, zurückgerollt |
| 13.12.2026 | PR #5 (R01, C01, C06) | unit 34, E2E 64, DB-Test erweitert | bestanden; CI grün |
| 13.12.2026 | PR #6 (Login, Sync) | unit 43, E2E 76 (ohne Konfig) / 78 (mit Konfig), Vercel-Deployment `/login` | bestanden; **Mailversand nicht geprüft** (Sandbox ohne Zugang zu supabase.co) |
| 14.12.2026 | PR #7 (C02, A01, C05, C06, D02, C08) | Zod 14 v2-Lektionen, Qualitätsreport, Wortliste, Längenprüfung, Logo-Rendering 16–192 px / Wortmarke 120–420 px light/dark | Schema gültig, 0 Befunde je v2-Lektion; Hinweis: hilfreiche Option in 8/14 deutlich die längste; Logo angenommen |
| 14.12.2026 | PR #8 (Integration) | lint, typecheck, content, unit 57, build; E2E ohne Konfig 94 + 10 übersprungen; mit Konfig 102 + 2 übersprungen; DB-Migration 4 angewendet | bestanden |
| 15.12.2026 | PR #9–18 (C03) | Zod alle 100 Lektionen, Qualitätsreport, Position der hilfreichen Option, Dubletten, Längensignal je Welt, Feedbacklänge je Welt, kritische Lektionen 28/29/44/47/48/50/62/78 inhaltlich gelesen | Schema gültig, 0 Blocker; **Revision**: Lektion 47 (Option „partial“ ermutigt Aggression), Feedback-Tiefe Welten 6–10 (Ø 72–92 Zeichen, überwiegend ein Satz; W1–W5 Ø 136–164) |
| 15.12.2026 | PR #19 (A02) | PNG-Dekodierung, Größen, Byte-Vergleich, Safe-Zone-Messung | 192/512/180/SVG angenommen; **Revision** maskable-512 (identisch mit icon-512, Motiv bis 219,8 px Radius > 204,8 px Safe Zone) |
| 15.12.2026 | PR #20 (C04) | Zod-Vertrag, alle Rufnummern und Zeiten per Websuche gegengeprüft | angenommen, fachliche Prüfung offen |
| 15.12.2026 | PR #21 (C09/C07b) | 145 Fälle: IDs/Antworten eindeutig, Stufenzahl = Rubrikzahl je Lektion, Wertebereich, Flag-Verteilung; lokaler PII-Hinweis gegen alle Fälle | strukturell fehlerfrei; lokaler Hinweis verfehlte P-04 (Name + Geburtsdatum) → Erkennung ergänzt, danach 13/13 erkannt, 0 Fehlalarme in 132 Nicht-PII-Fällen und allen Lektionstexten |
| 15.12.2026 | PR #22 (Integration) | lint, typecheck, content, unit 65, build; E2E mit Konfig 122 + 2 übersprungen, ohne Konfig 114 + 10 übersprungen; Screenshots m1-c03 | bestanden |

## Offene Release-Gates (vor jeder öffentlichen Nutzung)
| Gate | Status | Verantwortlich |
|---|---|---|
| Site URL und Redirect-Liste gesetzt | offen | Projektinhaberin (Runbook §1) |
| Magic-Link-Template mit Code | offen | Projektinhaberin (Runbook §2) |
| Eigener SMTP inkl. AVV, SPF/DKIM/DMARC | offen | Projektinhaberin (Runbook §3) |
| Echte Zustellung und Anmeldung, mobil und Desktop (A1–A4) | offen | gemeinsam |
| Übernahme auf gemeinsam genutztem Gerät (A5) | automatisiert mit Mock bestanden, real offen | gemeinsam |
| Abmelden mit ausstehendem Sync (A7) | automatisiert mit Mock bestanden, real offen | gemeinsam |
| Kontolöschung inkl. Datenbankprüfung (A8) | DB-Test bestanden (Verweigerung ohne frische Anmeldung), realer Durchlauf offen | gemeinsam |
| Rechtlich geprüfte Datenschutzerklärung | offen | Projektinhaberin |
| Fachliche Freigabe der Inhalte (alle `needs_expert_review`) | offen | Fachperson |
| Fachliche Prüfung der Sicherheitstexte C04 und der Hilfeangebote | offen | Fachperson |
| Maskierbares App-Icon (A02-Revision) | offen | ChatGPT |
| Vercel-Deployment-Schutz bewusst entscheiden (aktuell nur für Team-Mitglieder sichtbar) | offen | Projektinhaberin |
