# Coaching-System für Sergei — Implementierungsplan

> **Für agentische Worker:** Dies ist ein Mehr-Session-Plan. **Nicht jede Aufgabe eine neue Session** —
> arbeite so viele Tasks wie möglich pro Session ab. Steps nutzen Checkbox-Syntax (`- [ ]`).
> Resume-Protokoll steht in `../CLAUDE.md`. Nach jedem Task: Checkbox hier setzen + Eintrag in `progress.md`.

**Goal:** Ein selbst-fortsetzendes Coaching-System (Experten-Subagenten + recherche-geprüfte Wissens-Docs
+ Markdown-Logs + GitHub-Pages-Tracker-App) rund um `fitness-plan-2026-07.md` aufbauen.

**Architecture:** Statisch, kein Backend. `CLAUDE.md` steuert den Mehr-Session-Ablauf; `docs/` hält
Wissen/Pläne/Logs; `.claude/agents/` hält Subagenten; die App (Root, HTML/CSS/JS + localStorage)
trackt und exportiert nach `docs/logs/`.

**Tech Stack:** Markdown, Vanilla HTML/CSS/JavaScript, localStorage, GitHub Pages. Keine Frameworks.

## Global Constraints

- Sprache aller Inhalte: **Deutsch**.
- Ziel-Makros (verbatim): **1.900 kcal / 150 g Eiweiß / 160–170 g KH / 60 g Fett** pro Tag.
- Feste Wochen-Anker (verbindlich): **Di = Laufen + Kraft (Doppeltag)**, **Mi = BJJ abends**, **Do = Kraft**.
- Priorität Training: **Kraft 3× > Laufen 2× > BJJ 1×**, 1 Ruhetag.
- Fortschritt via **Maßband (Taille) + Trainingslog**, NICHT Waage.
- Nicht verhandelbar: Zigaretten null; Kraft progressiv mit Log; +2,5 kg bei erreichtem oberen Wdh-Ende;
  Deload alle 8–10 Wochen; jährliche Blutwerte.
- Jede Experten-Empfehlung ist **recherche-belegt** (Quelle in `docs/research/`).
- App: self-contained (alles inline), responsive, Light/Dark, kein externes CDN.
- Keine medizinische Diagnose — Gesundheitspunkte nur als Erinnerung.

---

## Phase 0 — Scaffolding & Steuerung

### Task 0.1: CLAUDE.md (Steuerzentrale) ✅
**Files:** Create `CLAUDE.md`
- [x] Resume-Protokoll schreiben: bei Session-Start lies `CLAUDE.md` → `docs/index.md` → `docs/plan.md` → `docs/progress.md`, finde nächste unerledigte T-Nummer, führe sie aus.
- [x] Regeln aufnehmen: mehrere Tasks/Session; nach jedem Task Checkbox + progress-Eintrag; am Ende „Starte neue Session und schreibe weiter" + nächste T-Nummer ausgeben.
- [x] Baseline + Wochen-Anker + Global Constraints verlinken (nicht duplizieren, auf `fitness-plan-2026-07.md` + `docs/` verweisen).
- **Done when:** Eine frische Session kann allein aus `CLAUDE.md` den Wiedereinstieg vollziehen.

### Task 0.2: docs/index.md (Master-Index) ✅
**Files:** Create `docs/index.md`
- [x] Verlinke alle Artefakte: Spec, plan, progress, jede experts/-Datei, research/, logs/, Agenten, App-Dateien.
- [x] Kurze 1-Zeilen-Beschreibung je Eintrag; Status (angelegt / offen).
- **Done when:** Index listet jedes existierende + geplante Artefakt mit Pfad und Zweck.

### Task 0.3: docs/progress.md (Verfolgung) ✅
**Files:** Create `docs/progress.md`
- [x] Tabellen-/Log-Format: Datum · Session · erledigte T-Nummern · Notizen · nächste T-Nummer.
- [x] Ersten Eintrag setzen (Setup: Design + plan erstellt).
- **Done when:** Format steht, erster Eintrag vorhanden.

---

## Phase 1 — Experten-Subagenten + recherche-geprüfte Wissens-Docs

> Muster je Experte: (a) Agent-Def in `.claude/agents/` anlegen, (b) via WebSearch/WebFetch 2–4 aktuelle,
> seriöse Quellen prüfen, Belege in `docs/research/<thema>-quellen.md`, (c) Wissens-Doc in `docs/experts/`
> schreiben, das den vorhandenen Plan bestätigt/verfeinert und Quellen zitiert.

### Task 1.1: Ernährungsberater ✅
**Files:** Create `.claude/agents/ernaehrungsberater.md`, `docs/experts/ernaehrung.md`, `docs/research/ernaehrung-quellen.md`
- [x] Agent-Def (name, description, tools inkl. WebSearch/WebFetch/Read/Write, model).
- [x] Recherche prüfen: Protein/kg für Muskelaufbau, Rekomposition bei ~25 % KFA, Makro-Verteilung, Protein-Timing (3–4 Portionen).
- [x] Wissens-Doc: feste 4-Slot-Struktur validieren, Makros gegen Recherche abgleichen, Warnsignal-Regel, freier-Abend-Regel; Quellen zitieren. (Slot-kcal berechnet; ~390 kcal bewusster Puffer)
- **Done when:** `docs/experts/ernaehrung.md` deckt Makros + 4 Slots + Warnsignale ab, jede Kernaussage belegt.

### Task 1.2: Muskelaufbau-Trainer ✅
**Files:** Create `.claude/agents/muskelaufbau-trainer.md`, `docs/experts/muskelaufbau.md`, `docs/research/muskelaufbau-quellen.md`
- [x] Agent-Def.
- [x] Recherche: Satz-/Wdh-Bereiche für Hypertrophie, progressive Überlastung, Deload-Frequenz, Trainingsvolumen/Woche.
- [x] Wissens-Doc: Pläne A/B/C bestätigen/verfeinern, +2,5-kg-Regel, Deload 8–10 Wo, „letzte 1–2 Wdh schwer"; Quellen. (Feinjustierung: Deload 6–8 Wo, Grundübungen 2–3 RIR)
- **Done when:** Doc validiert Progression + Deload + Volumen, belegt.

### Task 1.3: Marathon/Lauf-Trainer ✅
**Files:** Create `.claude/agents/marathon-trainer.md`, `docs/experts/marathon-laufen.md`, `docs/research/laufen-quellen.md`
- [x] Agent-Def.
- [x] Recherche: Laufvolumen bei paralleler Kraftpriorität, Interferenz-Effekt (Concurrent Training), Doppeltag-Reihenfolge, Regeneration.
- [x] Wissens-Doc: 2×/Woche (1× 8–10 km locker, 1× kurz), Doppeltag-Regel (Di: erst Lauf dann Kraft, Mahlzeit dazwischen), Interferenz minimieren; Quellen. (Verfeinerung: Di ≥3 h Abstand oder Kraft=Oberkörper)
- **Done when:** Doc deckt Lauf-Dosierung + Doppeltag + Interferenz ab, belegt.

### Task 1.4: BJJ-Trainer ✅
**Files:** Create `.claude/agents/bjj-trainer.md`, `docs/experts/bjj.md`, `docs/research/bjj-quellen.md`
- [x] Agent-Def.
- [x] Recherche: BJJ-Verletzungsprävention (Nacken/Knie/Schulter), Griffkraft-Training, Technik- vs. Ego-Sparring, Belastung bei 40+.
- [x] Wissens-Doc: 1×/Woche Technik>Ego, früh abklopfen, Prävention, Griffkraft (Hängen an Stange); Quellen. (Verfeinerung: Mi bewusst technik-lastig wg. Di→Mi→Do-Dichte)
- **Done when:** Doc deckt Prävention + Sparring-Ansatz ab, belegt.

### Task 1.5: Puls-Coach ✅
**Files:** Create `.claude/agents/puls-coach.md`, `docs/experts/puls-steuerung.md`, `docs/research/puls-quellen.md`
- [x] Agent-Def.
- [x] Recherche: HF-Max-Schätzung (Alter ~41), HF-Zonen, Ruhepuls-Messmethode, Trainingssteuerung nach Puls, Zone 2 vs. intensiv.
- [x] Wissens-Doc: Ruhepuls sauber messen (morgens, 60 s, 3 Tage), HF-Zonen-Tabelle für ~41 J., wann welche Zone; Quellen.
- **Done when:** Doc liefert konkrete HF-Zonen-Tabelle + Messprotokoll, belegt.

### Task 1.6: Wochenplan-Synthese ✅
**Files:** Create `docs/experts/wochenplan.md`
- [x] Konkreten 7-Tage-Plan aus Ankern ableiten: Di Lauf+Kraft A, Mi BJJ, Do Kraft B; Home-Leg-Day C + 2. Lauf + Ruhetag sinnvoll verteilen.
- [x] Cross-Check gegen alle 5 Experten-Docs (Interferenz, Regeneration, Doppeltag).
- **Done when:** Ein widerspruchsfreier Wochenplan steht, der alle Anker + Prioritäten erfüllt.

---

## Phase 2 — Markdown-Log-Vorlagen

### Task 2.1: Ernährungs-Log-Vorlage ✅
**Files:** Create `docs/logs/ernaehrung/_vorlage.md`
- [x] Wochen-Template: 7 Tage, feste 4 Slots vorbefüllt mit kcal/Eiweiß, Felder für variable Slots, Tages-Makrosumme vs. Ziel, freier-Abend-Marker.
- **Done when:** Eine Woche kann durch Kopieren der Vorlage getrackt werden; kompatibel zum App-Markdown-Export (Task 3.5).

### Task 2.2: Trainings-Log-Vorlage ✅
**Files:** Create `docs/logs/training/_vorlage.md`
- [x] Template je Einheitstyp (A/B/C/Lauf/BJJ): Übung · Sätze×Wdh×kg · „+2,5 kg?"-Spalte; Lauf: km/Zeit/Ø-Puls/Zone; BJJ: Technik/Notiz; Deload-Woche-Marker.
- **Done when:** Alle Einheitstypen abgedeckt; kompatibel zum App-Export.

---

## Phase 3 — Tracker-App (HTML/CSS/JS)

### Task 3.1: frontend-developer Agent ✅
**Files:** Create `.claude/agents/frontend-developer.md`
- [x] Agent-Def: baut die App, nutzt `frontend-design` Skill, self-contained/responsive/Light-Dark, Vanilla JS.
- **Done when:** Agent-Def vorhanden und dispatchbar.

### Task 3.2: App-Grundgerüst
**Files:** Create `index.html`, `style.css`, `app.js`
- [x] Tab-Navigation (Ernährung | Training | Export), Light/Dark, responsives Layout, eigenständiges Design (kein Template-Look).
- [x] Datenmodell + `localStorage`-Persistenz (Tages-/Wochenschlüssel), Datum-Auswahl (heute default).
- [x] Verify: lokal im Browser öffnen, Tabs wechseln, Reload → State bleibt erhalten. (Browser offline nicht installierbar → echter `app.js` via Node-`vm` in zwei getrennten Kontexten = Reload; Persistenz von Theme/Datum/Tab/Tagesdaten unabhängig bestätigt.)
- **Done when:** Gerüst lädt, Tabs funktionieren, State übersteht Reload.

### Task 3.3: Tab Ernährung
**Files:** Modify `index.html`, `style.css`, `app.js`
- [x] 4 feste Mahlzeiten-Karten mit hinterlegten kcal/Eiweiß (aus Plan), Abhaken addiert zum Tagestotal. (Mensa-Slot 3 mit Inline-Override kcal/EW.)
- [x] Variable Slots (Mensa, freier Abend, Pommes) per Schnell-Eingabe kcal/Eiweiß. (+ optional KH/Fett/Notiz, escapte Ausgabe.)
- [x] Tagesbalken gegen Ziele (1.900/150/165/60), farbliche Rückmeldung; Zähler „freier Abend diese Woche". (1×/ISO-Woche, serverseitig geblockt.)
- [x] Verify: einen Tag abhaken → Summen/Balken stimmen; Reload → bleibt. (Unabhängig per Node-`vm`: Summe 1760/154 mit Override exakt bestätigt, Reload-Persistenz + kein Tag-Überlauf.)
- **Done when:** Ernährungstag lässt sich vollständig tracken, Summen korrekt.

### Task 3.4: Tab Training ✅
**Files:** Modify `index.html`, `style.css`, `app.js`
- [x] Einheit wählen (A/B/C/Lauf/BJJ); Kraft: vorbefüllte Übungen mit letztem Gewicht, Sätze×Wdh×kg loggen, **Auto-Vorschlag +2,5 kg** bei erreichtem oberen Wdh-Ende. (Übungen aus Log-Vorlage; „letztes Gewicht" = jüngstes früheres Datum gleichen Typs; Vorschlag nur wenn ALLE geloggten Sätze ≥ oberes Ziel.)
- [x] Lauf: km/Zeit/Ø-Puls/HF-Zone. BJJ: Technik-Fokus + Notizen. Deload-Erinnerung alle 8–10 Wochen (Zähler seit letztem Deload). (HF-Zonen Karvonen Z1–Z5; Deload-Status ok/warnung(≥8)/kritisch(≥10) aus `settings.deloadLetztesDatum`.)
- [x] Verify: eine Kraft-Einheit loggen, oberes Wdh-Ende → +2,5-kg-Vorschlag erscheint; Reload → bleibt. (Unabhängig per Node-`vm`: 23/23 Checks — Vorschlag true/false, letztes Gewicht 50 kg über 2 Tage, Lauf/BJJ/Doppeltag, Deload 8/10 Wo, Reload-Persistenz, Ernährung unverändert.)
- **Done when:** Alle Einheitstypen loggbar, Progression + Deload-Logik greifen.

### Task 3.5: Export (Markdown + JSON) ✅
**Files:** Modify `index.html`, `style.css`, `app.js`
- [x] Export-Knopf: aktueller Tag/Woche → Markdown (Format identisch zu Vorlagen 2.1/2.2) ODER JSON, als Download. (Zeitraum Tag/Woche × Format MD/JSON; `Blob`+`URL.createObjectURL`+`<a download>`, Object-URL wird freigegeben; Dateiname `formkurve-<datum|kw>.md|json`.)
- [x] Verify: Export eines getrackten Tages → Markdown öffnet sauber, passt zu `docs/logs`-Vorlage. (Unabhängig per Node-`vm`: 22/22 — Tag/Woche-MD-Struktur, +2,5-kg-Spalte, JSON round-trip, Pipe/`<script>`-Neutralisierung, Reload; erzeugtes Muster-MD manuell gesichtet = vorlagenkonform.)
- **Done when:** Export erzeugt logs-kompatibles Markdown und JSON.

### Task 3.6: Code-Review ✅
- [x] `code-review` Skill (high effort) über die neu geschriebenen App-Sektionen (Training T3.4 + Export T3.5) laufen lassen; Findings beheben. 6 Findings: 2 Correctness/UX behoben, 4 Cleanup an T3.7 übergeben.
  - Behoben: (a) `holeDeloadStatus` zeigte „vor -N Wochen", wenn ein Tag vor dem letzten Deload betrachtet wird → negativer Abstand wird nun neutral abgefangen; (b) „Deload heute markieren" setzte das gewählte statt heutige Datum → `markiereDeloadHeute` nutzt jetzt `todayISO()`.
  - Offen für T3.7 (Cleanup): tote CSS-Klasse `.panel-placeholder`; ID-Generator-Duplikat `neueEinheitId`/`neueVariableId`; toter `|| 3`-Fallback in `baueKraftEinheitMarkdown`; unsichtbare Tabs werden bei Datumswechsel mit-gerendert (Effizienz).
- **Done when:** Keine offenen Correctness-Findings. ✔ (Verify `verify-t36.js` 5/5; Regression t34 23/23, t35 22/22, `node -c` sauber.)

### Task 3.7: Vereinfachung ✅
- [x] `code-simplifier` Agent über die App; Vereinfachungen übernehmen, Funktionalität unverändert. Umgesetzt: (1) tote CSS-Klassen entfernt (`.panel-placeholder`/`.placeholder-eyebrow`/`.placeholder-title`, Grund + Media-Query); (2) ID-Generatoren `neueVariableId`/`neueEinheitId` → gemeinsames `neueId(prefix)`; (3) toter `|| 3`-Fallback in `baueKraftEinheitMarkdown` entfernt; (4) Effizienz: neuer Helper `rendereNurWennSichtbar()` — nur der sichtbare Tab rendert (Datumswechsel rendert aktiven Tab, inaktive rendern lazy beim Sichtbarwerden), Erstrender des Start-Tabs gesichert.
- **Done when:** Code vereinfacht, alle Verify-Schritte weiter grün. ✔ (Regression t34 23/23, t35 22/22, t36 5/5, `node -c` sauber; zusätzlicher DOM-Render-Test `verify-t37.js` 8/8 für die Lazy-Render-Umstellung; keine Restreferenzen.)

### Task 3.8: End-to-End-Verifikation ✅
- [x] Kompletten Tag (Ernährung + Training) tracken, exportieren, Reload — alles konsistent. E2E-Skript `verify-t38.js` (Node-`vm`, zwei Kontexte = Reload): Ernährung (4 Slots + Mensa-Override 600/40 + Zusatzeintrag + freier Abend → Summe **1680 kcal/175 g EW**), Training (Kraft A mit +2,5-Vorschlag 70→72,5, Lauf, BJJ = 3 Einheiten), alle 4 Exporte (Tag/Woche × MD/JSON) konsistent, Reload byte-identisch (MD + JSON) und Datum/freier Abend erhalten.
- **Done when:** Voller Flow nachweislich funktioniert. ✔ (**17/17** Checks.)

---

## Phase 4 — GitHub-Pages-Deploy

### Task 4.1: Git-Init & Commit
**Files:** Create `.gitignore`, `README.md`
- [ ] `git init`, sinnvolle `.gitignore`, README (Zweck, App-Nutzung, Deploy-Hinweis), erster Commit.
- **Done when:** Repo initialisiert, alles committet.

### Task 4.2: Pages aktivieren (User-Schritte)
- [ ] Anleitung: GitHub-Repo anlegen, pushen, Pages „from root/main" aktivieren (interaktive `gh`/Login-Schritte per `!` durch den User).
- [ ] URL in `README.md` + `docs/index.md` eintragen.
- **Done when:** App ist unter der Pages-URL erreichbar.

---

## Self-Review (bei Planerstellung durchgeführt)
- Spec-Abdeckung: 5 Experten (P1.1–1.5), Puls extra ✓, App Ernährung+Training ✓, localStorage+Export ✓,
  Markdown-Logs parallel (P2 + T3.5) ✓, Mehr-Session-Protokoll (T0.1) ✓, GitHub Pages (P4) ✓,
  Wochen-Anker (Constraints + T1.6) ✓, Recherche-Pflicht (P1) ✓, Review+Simplify (T3.6/3.7) ✓.
- Keine Platzhalter (jede Task hat konkrete Done-Kriterien).
