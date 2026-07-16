# Design-Spec — Coaching-System für Sergei

> Stand: 2026-07-10 · Quelle: `fitness-plan-2026-07.md` + Brainstorming-Session
> Status: **abgenommen** (User: „sonst passt alles, los")

---

## 1. Zweck & Kontext

Ein **selbst-fortsetzendes Mehr-Session-System**, das Sergeis Fitness- & Ernährungsvorhaben
(Rekomposition: Muskelaufbau + Taille runter, 12–18 Monate) operativ unterstützt.

Nutzer-Baseline (aus `fitness-plan-2026-07.md`):
- fast 41 J., 173 cm, 76–77 kg, ~25 % KFA, Ruhepuls ~70 (unsicher)
- Ziel-Makros: **~1.900 kcal / 150 g Eiweiß / 160–170 g KH / 60 g Fett**, feste 4-Slot-Ernährung
- Training: 6 Einheiten/Woche, Priorität **Kraft 3× > Laufen 2× > BJJ 1×**, 1 Ruhetag
- Nicht verhandelbar: Zigaretten null, Kraft progressiv (Log!), jährliche Blutwerte, Schlaf + soziale Termine halten

## 2. Feste Wochen-Anker (Nutzer-Vorgabe, verbindlich für die Planung)

| Tag | Fix | Slot |
|---|---|---|
| Dienstag | Laufen **+** Fitnessstudio (Doppeltag) | Lauf 1 + Kraft A |
| Mittwoch | BJJ (abends) | BJJ |
| Donnerstag | Fitnessstudio | Kraft B |

Ableitung des Rests (durch Experten zu verfeinern, nicht in Stein): Home-Leg-Day (Kraft C) + 2. Lauf
+ Ruhetag auf die übrigen Tage verteilen. Doppeltag-Regel (Di): erst Lauf, dann Kraft, Mahlzeit dazwischen.

## 3. Architektur — Ordnerstruktur

```
/home/swittche/-Documents/--test/
├── CLAUDE.md                  # Einstieg: Resume-Protokoll, Regeln, Links
├── fitness-plan-2026-07.md    # (vorhanden) Quell-Referenz
├── index.html · style.css · app.js   # Tracker-App (Repo-Root → GitHub Pages zero-config)
├── docs/
│   ├── index.md               # Master-Index über alles
│   ├── plan.md                # indexierter Mehr-Session-Plan (T1, T2 … Checkboxen, Phasen)
│   ├── progress.md            # Verfolgung / Realisierung pro Session
│   ├── design-coaching-system.md   # dieses Dokument
│   ├── experts/               # recherche-geprüftes Wissen je Rolle
│   │   ├── ernaehrung.md · muskelaufbau.md · marathon-laufen.md · bjj.md · puls-steuerung.md
│   ├── research/              # Roh-Recherchequellen + Zitate (Belege)
│   └── logs/
│       ├── ernaehrung/        # Ernährungs-Tagebücher (.md, pro Woche)
│       └── training/          # Trainings-Tagebücher (.md, pro Woche)
└── .claude/agents/            # Subagenten-Definitionen
    ├── ernaehrungsberater.md · muskelaufbau-trainer.md · marathon-trainer.md
    ├── bjj-trainer.md · puls-coach.md
    └── frontend-developer.md
```

Review nutzt **vorhandene** Werkzeuge: `code-review` Skill + `code-simplifier` Agent (kein eigener Reviewer-Agent).

## 4. Die 5 Experten-Subagenten

Jeder ist `.claude/agents/*.md` (Frontmatter: name, description, tools, model). Aufgabe: das jeweilige
Wissens-Doc in `docs/experts/` pflegen (recherche-geprüft) + domänenspezifische Planung liefern.

| Agent | Verantwortung |
|---|---|
| Ernährungsberater | Makros, feste 4-Slot-Struktur, Rekomposition, Protein-Timing, Warnsignal-Regel |
| Muskelaufbau-Trainer | Kraftpläne A/B/C, Progression (+2,5 kg), Deload, Satz-/Wdh-Steuerung |
| Marathon/Lauf-Trainer | 2×/Woche Lauf, Gesundheitserhalt, Doppeltag-Logik, Regeneration |
| BJJ-Trainer | Technik>Ego, Verletzungsprävention (Nacken/Knie), Griffkraft |
| Puls-Coach | HF-Zonen, Ruhepuls-Messung, Trainingssteuerung nach Puls, Cardio-Kraft-Balance |

**Recherche-Pflicht:** Jede generierte Empfehlung wird per WebSearch/WebFetch gegen aktuelle Quellen
geprüft; Belege + Links landen in `docs/research/`. Experten-Docs zitieren ihre Quellen.

## 5. Tracker-App (HTML/CSS/JS, GitHub Pages)

- **Tab Ernährung:** 4 feste Mahlzeiten-Karten mit hinterlegten kcal/Eiweiß → abhaken addiert zum
  Tagestotal. Variable Slots (Mensa, freier Abend, Pommes 2–3×/Wo) per Schnell-Eingabe.
  Tagesbalken gegen Ziele (1.900/150/165/60). Zähler „1 freier Abend/Woche".
- **Tab Training:** Einheit wählen (Studio A/B/Home C/Lauf/BJJ). Kraft: vorbefüllte Übungen mit letztem
  Gewicht, Sätze×Wdh×kg loggen, **Auto-Vorschlag +2,5 kg** bei erreichtem oberen Wdh-Ende. Lauf:
  km/Zeit/Ø-Puls/HF-Zone. BJJ: Technik-Fokus + Notizen. Deload-Erinnerung alle 8–10 Wochen.
- **Speicherung:** `localStorage` + **Export-Knopf** → Tag/Woche als **Markdown** (fürs `docs/logs/`)
  oder JSON. Brücke zwischen App und Markdown-Logs.
- **Bau-Kette:** `frontend-developer` Agent (nutzt `frontend-design` Skill) baut → `code-review` Skill
  prüft → `code-simplifier` Agent vereinfacht.
- **Design:** eigenständig, kein Template-Look; Light/Dark; responsive; alles inline/self-contained.

## 6. Mehr-Session-Protokoll (Kern)

`CLAUDE.md` legt fest, was bei **jedem Session-Start** passiert:
1. `CLAUDE.md` lesen → `docs/index.md` → `docs/plan.md` → `docs/progress.md`
2. Nächste **unerledigte** Aufgabe (T-Nummer) finden und ausführen — **mehrere Tasks pro Session
   erlaubt**, nicht jede Aufgabe eine neue Session.
3. Nach jedem Task: Checkbox in `plan.md` setzen + Eintrag in `progress.md` schreiben.
4. Am Ende eines Arbeitsblocks: **„Starte neue Session und schreibe weiter"** ausgeben + welche
   T-Nummer als Nächstes dran ist.

`plan.md` ist in **Phasen** gegliedert, jede Aufgabe eine indizierte Checkbox:
- **Phase 0** Scaffolding (CLAUDE.md, index.md, plan.md, progress.md)
- **Phase 1** Experten-Subagenten + recherche-geprüfte Wissens-Docs (5×)
- **Phase 2** Markdown-Log-Vorlagen (Ernährung + Training)
- **Phase 3** Tracker-App bauen (Dev → Review → Simplify)
- **Phase 4** GitHub-Pages-Deploy (git init, Pages-Setup)

## 7. Nicht-Ziele (YAGNI)

- Kein Backend/Server, keine Accounts, kein Cloud-Sync (statisches GitHub Pages).
- Keine medizinische Beratung; Blutwerte/Check-ups nur als Erinnerung, nicht als Diagnose.
- Kein eigener Reviewer-Agent (vorhandene Werkzeuge nutzen).
- Keine Waagen-Fixierung — Fortschritt via Maßband (Taille) + Trainingslog.

## 8. Erfolgskriterien

- Neue Session kann allein aus `CLAUDE.md` + `docs/` nahtlos weiterarbeiten.
- 5 Experten-Docs existieren, jede Kernaussage recherche-belegt.
- App trackt feste Mahlzeiten + Kalorien + Trainings-Log, exportiert Markdown/JSON, läuft auf GitHub Pages.
- Markdown-Logs und App-Export sind kompatibel.
