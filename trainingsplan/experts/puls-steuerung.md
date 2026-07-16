# Puls-Steuerung — Wissens-Doc (Sergei)

Stand: 2026-07-10 · Quellenbelege: `docs/research/puls-quellen.md`
Profil: 41 Jahre, 173 cm, 76–77 kg, Läuft 2×/Woche (Gesundheitserhalt), Ruhepuls ~70 (noch nicht sauber gemessen).

> Kein medizinischer Rat / keine Diagnose. Die Zahlen sind Schätzungen. Bei Auffälligkeiten (Schwindel, Brustschmerz, unregelmäßiger Puls, ungewöhnlich hoher/niedriger Puls) ärztlich abklären lassen.

---

## 1. HFmax — Berechnung (beide Formeln)

Für **41 Jahre**:

| Formel | Rechnung | HFmax |
|---|---|---|
| 220 − Alter | 220 − 41 | **179 bpm** |
| Tanaka (208 − 0,7 × Alter) | 208 − (0,7 × 41) = 208 − 28,7 = 179,3 | **≈ 179 bpm** |

**Hauptwert (Tanaka): HFmax = 179 bpm.**
Besonderheit: Bei genau 41 Jahren liefern beide Formeln praktisch denselben Wert (179). Der Unterschied wächst erst mit dem Alter (Tanaka fällt flacher).

Für Karvonen: **Herzfrequenzreserve (HFR) = HFmax − Ruhepuls = 179 − 70 = 109 bpm.**

---

## 2. HF-Zonen-Tabelle für Sergei (App-tauglich)

Basis: HFmax 179 bpm (Tanaka), Ruhepuls 70 bpm.
Zwei Berechnungsmethoden — **Karvonen ist für die Steuerung empfohlen** (bezieht den Ruhepuls ein), %HFmax als einfache Referenz.

| Zone | Intensität | %HFmax → bpm | Karvonen (HFR) → bpm | Zweck |
|---|---|---|---|---|
| **1** | 50–60 % | 90–107 | **125–135** | Aufwärmen, Cool-down, Regeneration. Sehr leicht, volle Unterhaltung. |
| **2** | 60–70 % | 107–125 | **135–146** | Grundlagenausdauer, Fettstoffwechsel, aerobe Basis. Locker, Sprechen möglich. |
| **3** | 70–80 % | 125–143 | **146–157** | Aerobe Ausdauer/Tempo. Sprechen wird kürzer. |
| **4** | 80–90 % | 143–161 | **157–168** | Schwellenbereich, hart, nur intervallweise. |
| **5** | 90–100 % | 161–179 | **168–179** | Maximal, kurze Spitzen/Intervalle. |

**Warum unterscheiden sich die bpm-Werte?** Karvonen addiert den Ruhepuls wieder auf die skalierte Reserve; darum liegen die bpm pro Zone höher als bei reiner %HFmax. Karvonen ist individueller.

### Rechenwege (nachvollziehbar)

**%HFmax:** bpm = Prozent × 179.
- Z1: 0,50×179 = 89,5 ≈ 90 … 0,60×179 = 107,4 ≈ 107
- Z2: 107 … 0,70×179 = 125,3 ≈ 125
- Z3: 125 … 0,80×179 = 143,2 ≈ 143
- Z4: 143 … 0,90×179 = 161,1 ≈ 161
- Z5: 161 … 1,00×179 = 179

**Karvonen:** bpm = 70 + Prozent × 109 (HFR = 109).
- Z1: 70+0,50×109 = 124,5 ≈ 125 … 70+0,60×109 = 135,4 ≈ 135
- Z2: 135 … 70+0,70×109 = 146,3 ≈ 146
- Z3: 146 … 70+0,80×109 = 157,2 ≈ 157
- Z4: 157 … 70+0,90×109 = 168,1 ≈ 168
- Z5: 168 … 70+1,00×109 = 179

---

## 3. Empfehlung für die 2 Läufe/Woche

Ziel = Gesundheitserhalt bei geringem Zeit-/Belastungsaufwand. Empfehlung: **polarisiert-light** statt zweimal „mittelhart".

- **Lauf 1 — locker & länger: Zone 2** (Karvonen **135–146 bpm**, entspannt am unteren Ende halten).
  Baut aerobe Basis + Fettstoffwechsel auf, geringe Erholungslast, nachhaltig. Faustregel: Sprechen in ganzen Sätzen muss möglich bleiben.
- **Lauf 2 — kürzer & etwas flotter: oberes Zone 2 bis Zone 3** (Karvonen **~145–157 bpm**), optional am Ende ein paar kurze Steigerungen Richtung Zone 4.
  Setzt einen leichten Temporeiz, ohne die Woche zu überlasten.

Der Großteil des Laufvolumens (grob 80 %) sollte in Zone 1–2 liegen. Zone 4–5 nur dosiert und nur, wenn sich Sergei fit/erholt fühlt.

---

## 4. Ruhepuls — Messprotokoll

Ruhepuls sauber bestimmen (aktuell nur „~70" geschätzt):

1. **Wann:** Morgens direkt nach dem Aufwachen, **bevor** du aufstehst.
2. **Position:** Ruhig **liegen bleiben**; Aufstehen treibt den Puls sofort hoch.
3. **Dauer:** Über **60 Sekunden** zählen (nicht 15 s × 4 — genauer über die volle Minute) oder Pulsuhr/Brustgurt nutzen.
4. **Wiederholung:** An **mehreren Tagen** (z. B. 5–7) messen und **Mittelwert** bilden. Immer gleich messen.
5. Alternative tagsüber: 10 min ruhig liegen, dann messen.

**Als Erholungsmarker:** Tägliche Schwankung von 2–3 bpm ist normal. Ein Morgen mit **+8–10 bpm** über dem persönlichen Normalwert deutet auf unvollständige Erholung, beginnende Krankheit oder Übermüdung — an solchen Tagen eher locker (Zone 1–2) oder Pause. Sinkt der Ruhepuls über Wochen/Monate, ist das ein gutes Zeichen für steigende aerobe Fitness.

---

## 5. Wichtiger Hinweis: Formel vs. individuelle Messung

- HFmax-Formeln (220−Alter, Tanaka) haben eine Streuung von **±10–15 bpm** je Person. Sergeis wahre HFmax kann also z. B. bei ~165 oder ~190 liegen.
- Die Zonen-bpm oben sind ein **guter Startpunkt**, kein exakter Wert. Nach ein paar Wochen anhand des **subjektiven Empfindens** (Sprechtest: locker sprechen = Zone 2) kalibrieren.
- Genauer wird es über einen **Feldtest** (z. B. beobachtete Spitzen-HF bei harter Belastung) oder eine **Leistungsdiagnostik** (Laktat/Spiroergometrie). Für reinen Gesundheitserhalt ist das optional.
- Sobald der Ruhepuls sauber gemessen ist, die **Karvonen-Zonen mit dem echten Wert neu berechnen** (aktuell mit 70 gerechnet).
