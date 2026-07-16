# Formkurve — Coaching-Tracker

Statischer, offline-first Tracker für **Ernährung und Training**. Läuft vollständig
lokal im Browser — **kein Backend, kein Build-Schritt, kein Framework, keine externen
Requests**. Alle Daten bleiben via `localStorage` auf dem Gerät.

> Persönliches Projekt rund um einen Rekompositions-Trainingsplan. Der Tracker ist der
> App-Teil eines größeren, dokumentierten Coaching-Systems (siehe [`docs/`](docs/)).

---

## Funktionsumfang

- **Ernährung** — 4 feste Mahlzeiten-Slots mit hinterlegten kcal/Eiweiß, Abhaken addiert
  zum Tagestotal; variable Zusatz-/Puffer-Einträge; Tages-Makrobalken gegen Ziele
  (1.900 kcal / 150 g EW / 165 g KH / 60 g Fett) mit farblicher Rückmeldung;
  „freier Abend" 1×/ISO-Woche.
- **Training** — Einheiten für Kraft A/B/C, Lauf und BJJ. Kraft mit vorbefüllten Übungen,
  „letztem Gewicht" aus der Historie und automatischem **+2,5-kg-Vorschlag** bei erreichtem
  oberem Wiederholungsende; Lauf mit km/Zeit/Ø-Puls/HF-Zone; BJJ mit Technik-Fokus;
  Deload-Erinnerung (8–10-Wochen-Intervall).
- **Export** — aktueller Tag oder ISO-Woche als **Markdown** (Format identisch zu den
  Vorlagen unter `docs/logs/`) oder **JSON**, als Datei-Download.

## Technischer Überblick

| Aspekt | Umsetzung |
|---|---|
| Stack | Vanilla **HTML + CSS + JavaScript**, keine Dependencies |
| Build | **keiner** — die Dateien werden direkt ausgeliefert |
| Persistenz | `localStorage`, versioniertes Schema (`schemaVersion`) mit defensiver Migration/Normalisierung beim Laden |
| Datenmodell | Tages-Keys `days["YYYY-MM-DD"]`, Wochen-Keys `weeks["YYYY-Www"]` (ISO-8601) |
| Rendering | Event-Delegation auf stabilen Containern, `innerHTML`-Rerender nur des **sichtbaren** Tabs |
| Self-contained | kein CDN, kein externer Font/Skript; SVG-Favicon inline |
| Theme | Light/Dark via `prefers-color-scheme` + manueller Umschalter |
| Responsiv | mobil-first, Touch-Ziele ≥ 44 px, untere Tab-Leiste |
| Barrierefreiheit | ARIA-Tab-Pattern, Tastaturnavigation, `prefers-reduced-motion`, Skip-Link |
| Robustheit | alle Nutzereingaben HTML-escaped; im Markdown-Export werden `\|`/Zeilenumbrüche neutralisiert |

Kurz: eine bewusst **framework-freie, abhängigkeitsfreie** Single-Page-App, die ohne
Toolchain lauffähig und deploybar ist.

## Lokal starten

Einfach `index.html` im Browser öffnen — mehr braucht es nicht. Wer einen lokalen Server
bevorzugt (z. B. um `file://`-Eigenheiten zu vermeiden):

```bash
python3 -m http.server 8000
# dann http://localhost:8000 aufrufen
```

## Deploy (GitHub Pages)

Die App ist statisch und wird direkt aus dem Repo-Root ausgeliefert:

1. Repo zu GitHub pushen.
2. **Settings → Pages → Source: „Deploy from a branch"**, Branch `main`, Ordner `/ (root)`.
3. Nach kurzer Zeit ist die App unter der Pages-URL erreichbar _(URL hier eintragen, sobald aktiv)_.

## Datenschutz

Keine Server, kein Tracking, keine Netzwerk-Requests. Sämtliche Eingaben liegen
ausschließlich im `localStorage` des jeweiligen Browsers und verlassen das Gerät nur, wenn
du selbst per Export eine Datei herunterlädst.

## Projektstruktur

```
index.html · style.css · app.js   # die Tracker-App (Repo-Root)
docs/                              # Coaching-System: Plan, Fortschritt, Experten-Wissen,
                                   #   Recherche-Belege, Log-Vorlagen
.claude/agents/                    # projektspezifische Subagenten-Definitionen
CLAUDE.md                          # Steuerzentrale des Mehr-Session-Projekts
```
