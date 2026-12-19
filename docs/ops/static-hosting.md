# Statische Variante (GitHub Pages)

Für die Nutzung ohne Server und ohne Konto. Alles läuft im Browser, der Lernstand liegt nur auf dem Gerät (localStorage).

## Bauen
```bash
mv .env.local /tmp/ 2>/dev/null || true     # Konto-Funktionen bleiben aus
npm run export:pages -- /papa-connect         # Pfad = Name des Pages-Repositorys
```
Ergebnis in `out/` (inkl. `.nojekyll` und `404.html`).

## Veröffentlichen
Inhalt von `out/` in das öffentliche Repository `eternity03238-commits/papa-connect` (Branch `main`, Wurzel) kopieren und pushen. GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
Adresse: https://eternity03238-commits.github.io/papa-connect/

## Grenzen gegenüber der Servervariante
- Kein Konto, keine Synchronisation zwischen Geräten. Browserdaten löschen löscht den Lernstand.
- Keine Sicherheits-Header (GitHub Pages setzt keine eigenen).
- Inhalte sind redaktionelle Entwürfe (`needs_expert_review`), bis eine Fachperson sie freigibt.

## Geprüft (19.12.2026)
- Komplette E2E-Suite gegen den statischen Export (ohne Unterpfad): 114 bestanden, 10 übersprungen (Konto-Tests).
- Rauchtest unter `/papa-connect/`: Navigation, Hilfe-Seite, Lektion 47 mit SOS-Hinweis, Speicherung nach Neuladen, Manifest und alle Icons 200, keine Fehler.
