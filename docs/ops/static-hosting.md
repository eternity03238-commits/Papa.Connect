# Statische Variante (GitHub Pages)

Für die Nutzung ohne eigenen Server und ohne E-Mail-Konto. Alles läuft im Browser; der Lernstand liegt auf dem Gerät (localStorage) und kann optional über einen **Zugangscode** zwischen Geräten abgeglichen werden (Supabase-RPCs `code_*`, nur der SHA-256 des Codes wird gespeichert, nur strukturierte Lernereignisse).

## Bauen
```bash
mv .env.local /tmp/ 2>/dev/null || true     # Konto-Funktionen bleiben aus
npm run export:pages -- /Papa.Connect         # Pfad = Name des Repositorys
```
Ergebnis in `out/` (inkl. `.nojekyll` und `404.html`).

## Veröffentlichen
Inhalt von `out/` als einzigen Commit auf den Branch `gh-pages` dieses (öffentlichen) Repositorys pushen. GitHub Pages: Settings → Pages → Deploy from a branch → `gh-pages` / root.
Adresse: https://eternity03238-commits.github.io/Papa.Connect/

Der Supabase-Linter meldet die `code_*`-Funktionen als „SECURITY DEFINER für anon ausführbar“. Das ist gewollt: Sie sind der einzige Zugang zu den Tabellen (RLS ohne Policies) und verlangen den 80-Bit-Code.

## Grenzen gegenüber der Servervariante
- Kein E-Mail-Konto. Ohne Zugangscode gilt: Browserdaten löschen löscht den Lernstand.
- Ein Free-Supabase-Projekt schläft nach längerer Inaktivität; der Abgleich wartet dann, die App läuft weiter.
- Keine Sicherheits-Header (GitHub Pages setzt keine eigenen).
- Inhalte sind redaktionelle Entwürfe (`needs_expert_review`), bis eine Fachperson sie freigibt.

## Geprüft (19.12.2026)
- Komplette E2E-Suite gegen den statischen Export (ohne Unterpfad): 114 bestanden, 10 übersprungen (Konto-Tests).
- Rauchtest unter `/papa-connect/`: Navigation, Hilfe-Seite, Lektion 47 mit SOS-Hinweis, Speicherung nach Neuladen, Manifest und alle Icons 200, keine Fehler.

## Geprüft (20.12.2026)
- Migration `access_code_sync` angewendet; Servertest als Rolle `anon` (zurückgerollt): Anlegen, Groß-/Kleinschreibung, Dedup per ID, Abholen, Freitext abgelehnt, unbekannter/ungültiger Code abgelehnt, kein direkter Tabellenzugriff.
- E2E mit Zugangscode (zwei Geräte, Fake-RPC): bestanden; Gesamtsuite im Code-Modus grün.
