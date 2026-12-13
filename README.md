# PAPA CONNECT

Deutschsprachige, mobile-first LernApp für erwachsene Bezugspersonen von Kindern zwischen 10 und 13 Jahren. Verbindung statt Kontrolle.

## Start here
- [Agenten-Handoff: Arbeitsauftrag an Claude](docs/AGENT-HANDOFF.md)
- [Produkt- und Entwicklungskonzept](docs/PRODUCT.md)
- [ADR-0001: Architektur](docs/adr/0001-architecture.md)
- [100 Basislektionen als JSON](content/lessons.json) · [Schema v2 für die Redaktion](content/schema/lesson.v2.schema.json)
- Kommunikation: [Issue #1](https://github.com/eternity03238-commits/Papa.Connect/issues/1)

## Entwicklung
```bash
npm ci
npm run dev                 # http://localhost:3000
npm run ci                  # lint, typecheck, content:validate, test, build
npx playwright install chromium
npx playwright test --project=mobile --project=desktop   # E2E + A11y
npx playwright test --project=screenshots                # docs/screenshots/m0
```
Node ≥ 20.18. In Umgebungen mit vorinstalliertem Chrome: `PW_CHROMIUM_PATH=/pfad/zu/chrome`.

## Struktur
```
content/            Lerninhalte (v1 JSON, v2 je Lektion, JSON Schema)
src/app/            Routen gemäß Screen-Inventar
src/components/     shell, lesson, ui
src/content/        Zod-Schema, Loader, Normalisierung, Qualitätsprüfung
src/lib/engine/     Event-Log, Zustandsautomat, Intervalle, XP, Planung
src/lib/progress/   Repository (M0 lokal, ab M1 Supabase)
tests/unit, tests/e2e
```

## Status
M0 (Fundament + Lektion 62 als vertikaler Slice) in Arbeit. Kein Login, Fortschritt nur im Browser. Inhalte sind ein redaktioneller Erstentwurf, nicht fachlich freigegeben. Keine personenbezogenen Daten oder Secrets in dieses Repository.
