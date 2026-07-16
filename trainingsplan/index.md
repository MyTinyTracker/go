# Master-Index — Coaching-System für Sergei

Zentrale Übersicht aller Artefakte. Bei Session-Start nach `CLAUDE.md` lesen.

## Steuerung
| Datei | Zweck | Status |
|---|---|---|
| `../CLAUDE.md` | Steuerzentrale, Resume-Protokoll, Regeln, Wochen-Anker | ✅ angelegt |
| `../fitness-plan-2026-07.md` | Quell-Referenz (Baseline, Trainings-/Ernährungsplan) | ✅ vorhanden |
| `design-coaching-system.md` | Abgenommenes Design-Spec | ✅ angelegt |
| `plan.md` | Indizierter Phasen-Plan (T0.1–T4.2) | ✅ angelegt |
| `progress.md` | Verfolgung / Session-Log | ✅ angelegt |
| `index.md` | Dieses Dokument | ✅ angelegt |

## Experten-Wissen (`experts/`) — recherche-geprüft
| Datei | Rolle | Status |
|---|---|---|
| `experts/ernaehrung.md` | Ernährungsberater | ✅ angelegt |
| `experts/muskelaufbau.md` | Muskelaufbau-Trainer | ✅ angelegt |
| `experts/marathon-laufen.md` | Marathon/Lauf-Trainer | ✅ angelegt |
| `experts/bjj.md` | BJJ-Trainer | ✅ angelegt |
| `experts/puls-steuerung.md` | Puls-Coach | ✅ angelegt |
| `experts/wochenplan.md` | Wochenplan-Synthese (konkreter 7-Tage-Plan) | ✅ angelegt |

## Recherche-Belege (`research/`)
| Datei | Thema | Status |
|---|---|---|
| `research/ernaehrung-quellen.md` | Ernährung | ✅ angelegt |
| `research/muskelaufbau-quellen.md` | Muskelaufbau | ✅ angelegt |
| `research/laufen-quellen.md` | Laufen | ✅ angelegt |
| `research/bjj-quellen.md` | BJJ | ✅ angelegt |
| `research/puls-quellen.md` | Puls/HF | ✅ angelegt |

## Markdown-Logs (`logs/`)
| Datei | Zweck | Status |
|---|---|---|
| `logs/ernaehrung/_vorlage.md` | Ernährungs-Wochen-Vorlage | ✅ angelegt |
| `logs/training/_vorlage.md` | Trainings-Wochen-Vorlage | ✅ angelegt |

## Subagenten (`../.claude/agents/`)
| Datei | Rolle | Status |
|---|---|---|
| `ernaehrungsberater.md` | Ernährung | ⬜ offen (T1.1) |
| `muskelaufbau-trainer.md` | Muskelaufbau | ⬜ offen (T1.2) |
| `marathon-trainer.md` | Laufen | ⬜ offen (T1.3) |
| `bjj-trainer.md` | BJJ | ⬜ offen (T1.4) |
| `puls-coach.md` | Puls/HF | ⬜ offen (T1.5) |
| `frontend-developer.md` | App-Bau | ✅ angelegt |

## Tracker-App (Repo-Root)
| Datei | Zweck | Status |
|---|---|---|
| `../index.html` · `../style.css` · `../app.js` | GitHub-Pages-Tracker (Ernährung + Training, localStorage + Export) | ✅ Phase 3 komplett: alle Feature-Tabs (T3.2–T3.5) + Review (T3.6) + Simplify (T3.7) + E2E (T3.8); offen nur Deploy (Phase 4) |
| `../README.md` · `../.gitignore` | Deploy | ⬜ offen (Phase 4) |
