# Test- und Abnahmeprotokoll

Fortlaufendes Protokoll aller Prüfungen. Jeder Eintrag nennt Stand, Befehl und tatsächliches Ergebnis. „Nicht geprüft“ wird ausdrücklich so benannt.

## Testumfang (Stand PR #8)
| Ebene | Werkzeug | Umfang |
|---|---|---|
| Content | `npm run content:validate` (Zod) | 100 Lektionen (14 v2), Welten, UI-Texte; Qualitätsreport mit Blockern und Hinweisen |
| Unit | Vitest | Engine (Zustände, Intervalle, XP, Planung), Kompass, Sync/Outbox, Wire-Whitelist, Datenschutz-Erkennung, Brand-Synchronität, Content-Verträge |
| Datenbank | `supabase/tests/rls_and_sync.sql` gegen das echte Projekt | RLS-Isolation, anon gesperrt, idempotenter Sync, serverseitige XP, Fälligkeit, Freitext-Abweisung, Kontolöschung nur nach frischer Anmeldung |
| E2E | Playwright, 390 px (Pixel 7) und 1440 px | Lernflow, XP-Idempotenz, Wiederholung (Uhr gesteuert), Onboarding, Kompass, Konto-Flüsse gegen gemockte Supabase-API, Login-Validierung |
| Barrierefreiheit | axe-core (WCAG 2.2 AA), light/dark | 10 Routen + Feedback-Schritt; 320 px ohne horizontales Scrollen |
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
| Vercel-Deployment-Schutz bewusst entscheiden (aktuell nur für Team-Mitglieder sichtbar) | offen | Projektinhaberin |
