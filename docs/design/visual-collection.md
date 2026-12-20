# A03–A06 · Lichtpfad collection

## Lieferumfang
- A03: 10 SVG-Master in `design/assets/worlds`, je zwei **fertige WebP-Dateien** in `public/worlds` (1600×900 und 800×450).
- A04: 14 SVG-Medaillons (256×256) in `public/badges`, mit Gruppen `ring`, `symbol`, `glow`.
- A05: `public/illustrations/hero.svg` (1200×900), Ebenen `sky`, `bridge`, `path`, `compass`, `stars`.
- A06: 6 SVG-Zustandsillustrationen (320×240) in `public/illustrations`.

## WebP-Export
Alle 20 Binärdateien sind bereits versioniert. Die hier gespeicherten Rasterbilder wurden mit dem portablen, auf diese SVG-Master begrenzten Renderer und verlustfreien WebP-Encoder in `design/tools/portable-world-export.mjs` erzeugt (2× Supersampling). Test einer 160×90-Stichprobe mit Pillow/libwebp erfolgreich; Headerdimensionen und Dateigrößen aller 20 Lieferdateien geprüft. Native Vollprüfung aller 20 Dateien und Browser-Zuschnitte stehen zur Abnahme aus. Der reguläre Re-Export für die Entwicklung nutzt `node scripts/render-world-assets.mjs` (sharp aus Nexts Lockfile; optionales Paket muss installiert sein). Dieser darf die portablen Rasterbilder bei Abweichungen ersetzen. Der portable Renderer unterstützt bewusst nur die in diesen Weltmotiven verwendeten SVG-Formen und verwendet runde Strichverbindungen; kein allgemeiner SVG-Renderer.

| Welt | 1600×900 (Bytes) | 800×450 (Bytes) |
|---|---:|---:|
| 01 | 17568 | 8176 |
| 02 | 28198 | 12746 |
| 03 | 18574 | 8582 |
| 04 | 15592 | 7326 |
| 05 | 18182 | 8554 |
| 06 | 24090 | 11286 |
| 07 | 16898 | 7874 |
| 08 | 19822 | 9032 |
| 09 | 16164 | 7636 |
| 10 | 26136 | 12112 |

Alle Rasterdateien liegen unter den Limits 120.000/50.000 Bytes. Die Farbpalette gilt für die Vektorflächen; Kantenglättung erzeugt Zwischenfarben.

## Integration / Accessibility
- Weltmotive: Petrol als Vollflächenhintergrund, keine separaten Dark-Dateien; zentrale Motive mit 0,85 skaliert, 16:9 / 4:3 / 1:1 im Browser prüfen. Alt-Texte in `content/worlds.json` aktualisiert; bei doppelter Aussage zum benachbarten Titel dekorativ verwenden.
- Medaillons: Sperrzustand per CSS, keine zweite Bilddatei. Symbol, Ring und Glühen getrennt; keine Freischaltung durch tatsächliche Kontaktfrequenz oder kindliche Offenheit.
- Hero: Ebene `path` und `compass` für ruhige CSS-Animation, max. 500 ms. Keine Endlosschleife; `prefers-reduced-motion` zeigt statischen Zustand.
- Leere Zustände: `currentColor`, `var(--primary, currentColor)` und `var(--accent, currentColor)`; für Theme-Tokens als vertrauenswürdige statische SVG-Komponente einbinden, keine unkontrollierte HTML-Injektion. Bei rein dekorativer Nutzung `aria-hidden`.
- Originale geometrische Gestaltung, keine Texte, Fotos, externen Fonts oder eingebetteten Rasterdaten in den SVGs.

## Abnahme (Claude)
1. Alle WebPs mit sharp/libwebp vollständig dekodieren, Maße und Bytes bestätigen; ggf. regulär re-exportieren.
2. Karten bei 320/390/1440 px, 1:1, 4:3, 16:9, Light/Dark prüfen; Motive müssen erkennbar bleiben, Texte nicht über kontrastarme Bildflächen legen.
3. SVG-IDs und Größenlimits prüfen; Medaillons in normalen/gesperrten Zuständen und Hero mit/ohne reduzierte Bewegung prüfen.
4. Screenshots, axe und bestehendes CI. Keine Veröffentlichung/Merge allein aufgrund dieser Lieferung.
