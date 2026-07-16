/* ==========================================================================
   Formkurve — Coaching-Tracker · app.js
   Grundgerüst (Task T3.2): Datenmodell + localStorage, Theme, Tab-Navigation,
   Datumsauswahl. Die Tab-Inhalte (Ernährung/Training/Export) docken in
   späteren Tasks (T3.3–T3.5) an die hier definierten Funktionen/DOM-IDs an.

   Andock-Punkte für spätere Tasks:
     - state                         → geladenes/aktuelles Datenobjekt (global)
     - getDay(state, datum)          → Tagesdaten für Ernährung/Training lesen
     - setDay(state, datum, tag)     → Tagesdaten schreiben + speichern
     - getWeek(state, wochenSchluessel) / setWeek(...)
     - MAHLZEITEN_SLOTS, TAGESZIELE  → feste Ernährungswerte
     - #ernaehrung-content, #training-content, #export-content → Container,
       deren Platzhalter-Inhalt durch echte UI ersetzt wird
     - onDateChange(callback)        → informiert spätere Tabs über Datumswechsel
     - onTabChange(callback)         → informiert spätere Tabs über Tab-Wechsel
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------
   * 1. Konstanten & Referenzdaten
   * ------------------------------------------------------------------ */

  var STORAGE_KEY = "coaching-tracker-v1";
  var SCHEMA_VERSION = 1;

  // Tages-Makroziele (siehe docs/experts/ernaehrung.md)
  var TAGESZIELE = { kcal: 1900, eiweiss: 150, kh: 165, fett: 60 };

  // Die 4 festen Mahlzeiten-Slots mit Startwerten (Frühstücks-Variante A;
  // Werte aus docs/experts/ernaehrung.md). kh/fett sind Richtwerte der
  // Standard-Zusammensetzung — anders als kcal/eiweiss aktuell nicht pro Tag
  // überschreibbar (siehe Ernährungs-Tagesschema in Abschnitt 5a).
  var MAHLZEITEN_SLOTS = [
    { id: "slot1", label: "Frühstück", detail: "60 g Haferflocken + 30 g Proteinpulver (Var. B: 3 Eier)", kcal: 340, eiweiss: 32, kh: 38, fett: 6 },
    { id: "slot2", label: "11 Uhr", detail: "Magerquark 250 g + Banane", kcal: 275, eiweiss: 31, kh: 34, fett: 1 },
    { id: "slot3", label: "Mittag (Mensa)", detail: "Beilage halbieren, Gemüse voll", kcal: 550, eiweiss: 35, kh: 45, fett: 18 },
    { id: "slot4", label: "Abend", detail: "Fritteusen-Protein + Salat + Schmand 10 %", kcal: 345, eiweiss: 48, kh: 7, fett: 10 }
  ];

  // Nur bei diesen Slots erlaubt die UI ein Überschreiben von kcal/Eiweiß für
  // den jeweiligen Tag (größter Schätz-Unsicherheitsposten laut Experten-Doc).
  var UEBERSCHREIBBARE_SLOTS = ["slot3"];

  // Trainings-Einheitstypen (T3.4)
  var TRAININGS_EINHEITEN_TYPEN = ["Kraft A", "Kraft B", "Kraft C", "Lauf", "BJJ"];

  // Deload-Erinnerung: alle 8–10 Wochen (T3.4)
  var DELOAD_INTERVALL_WOCHEN = { min: 8, max: 10 };

  // Vorbefüllte Kraft-Übungen je Einheitstyp (siehe docs/logs/training/_vorlage.md).
  // saetze = Ziel-Satzzahl (bei "2–3" wird das obere Ende genommen — steuert, wie
  // viele kg×Wdh-Felder gerendert werden). wdhUnten/wdhOben = Ziel-Wdh-Bereich für
  // die Double-Progression (+2,5 kg, sobald ALLE geloggten Sätze wdhOben erreichen).
  // wdhUnten/wdhOben === null bei reinen Max-Übungen (kein numerisches oberes Ende
  // → kein Progressions-Vorschlag, siehe zielLabel für die Anzeige).
  var KRAFT_UEBUNGEN = {
    "Kraft A": [
      { name: "Kniebeuge / Beinpresse", saetze: 3, wdhUnten: 6, wdhOben: 10 },
      { name: "Bankdrücken", saetze: 3, wdhUnten: 6, wdhOben: 10 },
      { name: "Rudern (Kabel/LH)", saetze: 3, wdhUnten: 8, wdhOben: 10 },
      { name: "Schulterdrücken", saetze: 3, wdhUnten: 8, wdhOben: 10 },
      { name: "Latzug", saetze: 3, wdhUnten: 8, wdhOben: 12 },
      { name: "Beincurls", saetze: 2, wdhUnten: 10, wdhOben: 12 }
    ],
    "Kraft B": [
      { name: "Kreuzheben / RDL", saetze: 3, wdhUnten: 6, wdhOben: 8 },
      { name: "Schrägbankdrücken", saetze: 3, wdhUnten: 8, wdhOben: 10 },
      { name: "Latzug enger Griff", saetze: 3, wdhUnten: 8, wdhOben: 12 },
      { name: "Dips / Trizeps Kabel", saetze: 3, wdhUnten: 8, wdhOben: 12 },
      { name: "Bizeps", saetze: 2, wdhUnten: 10, wdhOben: 12 },
      { name: "Wadenheben", saetze: 2, wdhUnten: 12, wdhOben: 15 }
    ],
    "Kraft C": [
      { name: "Goblet / Bulgarian Split Squats", saetze: 3, wdhUnten: 8, wdhOben: 12 },
      { name: "KH-Bankdrücken", saetze: 3, wdhUnten: 8, wdhOben: 10 },
      { name: "Einarm. Rudern", saetze: 3, wdhUnten: 8, wdhOben: 10 },
      { name: "KH-Schulterdrücken sitzend", saetze: 3, wdhUnten: 8, wdhOben: 10 },
      { name: "Beinheben liegend", saetze: 3, wdhUnten: null, wdhOben: null, zielLabel: "3×max" },
      { name: "Hängen an Stange (Griffkraft)", saetze: 3, wdhUnten: null, wdhOben: null, zielLabel: "2–3×max (Zeit)" }
    ]
  };

  // HF-Zonen nach Karvonen für den Lauf-Dropdown (siehe docs/experts/puls-steuerung.md)
  var HF_ZONEN = [
    { value: "Z1", label: "Z1 · 125–135 bpm · Regeneration" },
    { value: "Z2", label: "Z2 · 135–146 bpm · Grundlage" },
    { value: "Z3", label: "Z3 · 146–157 bpm · Tempo" },
    { value: "Z4", label: "Z4 · 157–168 bpm · Schwelle" },
    { value: "Z5", label: "Z5 · 168–179 bpm · Max" }
  ];

  /* ------------------------------------------------------------------
   * 2. Datumshilfen
   * ------------------------------------------------------------------ */

  // Lokales Datum (nicht UTC!) als "YYYY-MM-DD" — vermeidet Off-by-one-Fehler
  // durch Zeitzonen bei new Date().toISOString().
  function todayISO() {
    return dateToISO(new Date());
  }

  function dateToISO(d) {
    var jahr = d.getFullYear();
    var monat = String(d.getMonth() + 1).padStart(2, "0");
    var tag = String(d.getDate()).padStart(2, "0");
    return jahr + "-" + monat + "-" + tag;
  }

  function isoToDate(iso) {
    var teile = iso.split("-").map(Number);
    return new Date(teile[0], teile[1] - 1, teile[2]);
  }

  function verschiebeTag(iso, delta) {
    var d = isoToDate(iso);
    d.setDate(d.getDate() + delta);
    return dateToISO(d);
  }

  function formatDateGerman(iso) {
    try {
      var d = isoToDate(iso);
      return new Intl.DateTimeFormat("de-DE", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(d);
    } catch (e) {
      return iso;
    }
  }

  // ISO-8601-Wochenschlüssel "YYYY-Www" (Montag als Wochenstart, Woche 1 = die
  // Woche mit dem ersten Donnerstag des Jahres). Wird für Wochendaten
  // (freier Abend, Deload-Zählung) verwendet.
  function getWeekKey(iso) {
    var d = isoToDate(iso);
    // auf Donnerstag der aktuellen ISO-Woche verschieben
    var tagNr = (d.getDay() + 6) % 7; // Montag = 0 ... Sonntag = 6
    d.setDate(d.getDate() - tagNr + 3);
    var jahresBeginn = new Date(d.getFullYear(), 0, 4);
    var wochenNr =
      1 +
      Math.round(
        ((d.getTime() - jahresBeginn.getTime()) / 86400000 - 3 + ((jahresBeginn.getDay() + 6) % 7)) / 7
      );
    return d.getFullYear() + "-W" + String(wochenNr).padStart(2, "0");
  }

  /* ------------------------------------------------------------------
   * 3. Datenmodell — Default-Formen
   * ------------------------------------------------------------------ */

  // ------------------------------------------------------------------
  // Ernährungs-Tagesschema (ab T3.3) — je Tag unter days["YYYY-MM-DD"].ernaehrung:
  //
  //   slots: {
  //     slot1: { checked: bool, kcalOverride: number|null, eiweissOverride: number|null },
  //     slot2: { checked, kcalOverride, eiweissOverride },
  //     slot3: { checked, kcalOverride, eiweissOverride },  // UI erlaubt Override (Mensa)
  //     slot4: { checked, kcalOverride, eiweissOverride }
  //   },
  //   // kcalOverride/eiweissOverride === null  →  Startwert aus MAHLZEITEN_SLOTS gilt.
  //   variable: [
  //     { id: string, label: string, kcal: number, eiweiss: number,
  //       kh: number|null, fett: number|null, notiz: string }
  //   ],
  //   freierAbend: bool   // true, wenn DIESER Tag der (max. 1×/Woche) freie Abend ist —
  //                       // gespiegelt aus weeks[wocheKey].freierAbend.datum === dieser Tag
  //
  // Für den Markdown-Export (T3.5, Format siehe docs/logs/ernaehrung/_vorlage.md)
  // liefert je Slot ☑=checked, kcal/EW=Override-oder-Startwert, Notiz optional;
  // dazu Zusatz/Puffer-Zeilen aus `variable` und die Tagessumme aus berechneTagesSumme().
  // ------------------------------------------------------------------

  function createLeererSlotZustand() {
    return { checked: false, kcalOverride: null, eiweissOverride: null };
  }

  function createLeererTag() {
    return {
      ernaehrung: {
        slots: {
          slot1: createLeererSlotZustand(),
          slot2: createLeererSlotZustand(),
          slot3: createLeererSlotZustand(),
          slot4: createLeererSlotZustand()
        },
        // variable Einträge (Zusatz/Puffer, Mensa-Korrektur, freier Abend, …)
        variable: [],
        freierAbend: false
      },
      training: {
        // Liste geloggter Einheiten (T3.4), je Eintrag:
        // { id, typ, uebungen:[...] (nur Kraft A/B/C), lauf:{...} (nur Lauf),
        //   bjj:{...} (nur BJJ), notiz }
        einheiten: []
      }
    };
  }

  // Bringt einen (ggf. aus einem älteren Zustand geladenen) Tag defensiv auf
  // die aktuelle Ernährungs-Schema-Form — z. B. falls slots noch als reine
  // booleans vorliegen (Vorgänger-Form aus T3.2). Mutiert NICHT den
  // übergebenen Tag, gibt eine normalisierte Kopie zurück.
  function normalisiereErnaehrungsTag(tag) {
    var quelle = (tag && tag.ernaehrung) || {};
    var normalisiert = { slots: {}, variable: [], freierAbend: !!quelle.freierAbend };

    MAHLZEITEN_SLOTS.forEach(function (slotDef) {
      var vorhanden = quelle.slots && quelle.slots[slotDef.id];
      if (vorhanden && typeof vorhanden === "object") {
        normalisiert.slots[slotDef.id] = {
          checked: !!vorhanden.checked,
          kcalOverride: istZahl(vorhanden.kcalOverride) ? vorhanden.kcalOverride : null,
          eiweissOverride: istZahl(vorhanden.eiweissOverride) ? vorhanden.eiweissOverride : null
        };
      } else {
        // alte Form: slots[id] war ein reiner boolean
        normalisiert.slots[slotDef.id] = {
          checked: !!vorhanden,
          kcalOverride: null,
          eiweissOverride: null
        };
      }
    });

    if (Array.isArray(quelle.variable)) {
      normalisiert.variable = quelle.variable.map(function (eintrag) {
        return {
          id: eintrag.id || neueId("v"),
          label: typeof eintrag.label === "string" ? eintrag.label : "",
          kcal: istZahl(eintrag.kcal) ? eintrag.kcal : 0,
          eiweiss: istZahl(eintrag.eiweiss) ? eintrag.eiweiss : 0,
          kh: istZahl(eintrag.kh) ? eintrag.kh : null,
          fett: istZahl(eintrag.fett) ? eintrag.fett : null,
          notiz: typeof eintrag.notiz === "string" ? eintrag.notiz : ""
        };
      });
    }

    return normalisiert;
  }

  // Bringt einen (ggf. älteren/fehlenden) Tag defensiv auf die aktuelle
  // Trainings-Schema-Form — analog normalisiereErnaehrungsTag(). Baut die
  // Übungsliste einer Kraft-Einheit IMMER frisch aus KRAFT_UEBUNGEN auf
  // (Referenzdaten sind die Quelle der Wahrheit für Name/Zielbereich/
  // Satzzahl), übernimmt aber vorhandene kg/Wdh-Werte anhand des Übungsnamens.
  // Mutiert NICHT den übergebenen Tag.
  function normalisiereTrainingsTag(tag) {
    var quelle = (tag && tag.training) || {};
    var einheitenRoh = Array.isArray(quelle.einheiten) ? quelle.einheiten : [];
    var einheiten = einheitenRoh
      .map(normalisiereEinheit)
      .filter(function (einheit) {
        return einheit !== null;
      });
    return { einheiten: einheiten };
  }

  // Baut eine einzelne Einheit defensiv auf ihre aktuelle Schema-Form auf.
  // Gibt null zurück, wenn der Typ unbekannt/ungültig ist (verwirft solche
  // Datensätze beim Normalisieren). Wird auch beim Anlegen einer neuen
  // Einheit verwendet (einheitRoh dann nur mit {typ, id}).
  function normalisiereEinheit(einheitRoh) {
    if (!einheitRoh || typeof einheitRoh !== "object") {
      return null;
    }
    var typ = TRAININGS_EINHEITEN_TYPEN.indexOf(einheitRoh.typ) !== -1 ? einheitRoh.typ : null;
    if (!typ) {
      return null;
    }

    var einheit = {
      id: typeof einheitRoh.id === "string" && einheitRoh.id ? einheitRoh.id : neueId("e"),
      typ: typ,
      notiz: typeof einheitRoh.notiz === "string" ? einheitRoh.notiz : ""
    };

    if (KRAFT_UEBUNGEN[typ]) {
      var vorhandeneUebungen = Array.isArray(einheitRoh.uebungen) ? einheitRoh.uebungen : [];
      einheit.uebungen = KRAFT_UEBUNGEN[typ].map(function (def) {
        var vorhanden = vorhandeneUebungen.filter(function (u) {
          return u && u.name === def.name;
        })[0];
        var vorhandeneSaetze = vorhanden && Array.isArray(vorhanden.saetze) ? vorhanden.saetze : [];
        var saetze = [];
        for (var i = 0; i < def.saetze; i++) {
          var satzRoh = vorhandeneSaetze[i];
          saetze.push({
            kg: satzRoh && istZahl(satzRoh.kg) ? satzRoh.kg : null,
            wdh: satzRoh && istZahl(satzRoh.wdh) ? satzRoh.wdh : null
          });
        }
        return { name: def.name, saetze: saetze };
      });
    } else if (typ === "Lauf") {
      var laufRoh = einheitRoh.lauf || {};
      einheit.lauf = {
        km: istZahl(laufRoh.km) ? laufRoh.km : null,
        zeitMin: istZahl(laufRoh.zeitMin) ? laufRoh.zeitMin : null,
        puls: istZahl(laufRoh.puls) ? laufRoh.puls : null,
        zone: typeof laufRoh.zone === "string" ? laufRoh.zone : ""
      };
    } else if (typ === "BJJ") {
      var bjjRoh = einheitRoh.bjj || {};
      einheit.bjj = {
        technik: typeof bjjRoh.technik === "string" ? bjjRoh.technik : "",
        runden: istZahl(bjjRoh.runden) ? bjjRoh.runden : null,
        fruehAbgeklopft: !!bjjRoh.fruehAbgeklopft
      };
    }

    return einheit;
  }

  function createLeereWoche() {
    return {
      freierAbend: { eingeloest: false, datum: null }
    };
  }

  function createDefaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      settings: {
        // null = folgt Systemeinstellung (prefers-color-scheme); sonst "light"/"dark"
        theme: null,
        aktiverTab: "ernaehrung",
        ausgewaehltesDatum: todayISO(),
        // ISO-Datum des letzten Deloads — Basis für die Erinnerung in T3.4
        deloadLetztesDatum: null
      },
      // Tagesdaten, Schlüssel = "YYYY-MM-DD"
      days: {},
      // Wochendaten, Schlüssel = "YYYY-Www"
      weeks: {}
    };
  }

  /* ------------------------------------------------------------------
   * 4. Persistenz (localStorage)
   * ------------------------------------------------------------------ */

  // Prüft einmalig, ob localStorage überhaupt nutzbar ist (privater Modus /
  // deaktiviert kann Schreibzugriffe blockieren).
  function istStorageVerfuegbar() {
    try {
      var testKey = "__formkurve_test__";
      window.localStorage.setItem(testKey, "1");
      window.localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  var storageVerfuegbar = istStorageVerfuegbar();

  // Führt einen frisch aus localStorage geladenen Zustand defensiv auf die
  // aktuelle Schema-Form zusammen, damit fehlende Felder (z. B. nach einem
  // Update) nicht zu Abstürzen in späteren Tasks führen.
  function migrateState(rohZustand) {
    var frisch = createDefaultState();
    if (!rohZustand || typeof rohZustand !== "object") {
      return frisch;
    }

    var zustand = frisch;
    zustand.schemaVersion = SCHEMA_VERSION;

    zustand.settings = Object.assign({}, frisch.settings, rohZustand.settings || {});
    // Ohne gespeichertes Datum: heute als Default (Anforderung "Default = heute")
    if (!zustand.settings.ausgewaehltesDatum) {
      zustand.settings.ausgewaehltesDatum = todayISO();
    }

    zustand.days = rohZustand.days && typeof rohZustand.days === "object" ? rohZustand.days : {};
    zustand.weeks = rohZustand.weeks && typeof rohZustand.weeks === "object" ? rohZustand.weeks : {};

    return zustand;
  }

  function loadState() {
    if (!storageVerfuegbar) {
      return createDefaultState();
    }
    var roh = null;
    try {
      roh = window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      console.warn("Formkurve: localStorage nicht lesbar.", e);
      return createDefaultState();
    }
    if (!roh) {
      return createDefaultState();
    }
    try {
      return migrateState(JSON.parse(roh));
    } catch (e) {
      console.warn("Formkurve: gespeicherter Zustand war beschädigt, starte neu.", e);
      return createDefaultState();
    }
  }

  function saveState(zustand) {
    if (!storageVerfuegbar) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(zustand));
    } catch (e) {
      console.warn("Formkurve: Zustand konnte nicht gespeichert werden.", e);
    }
  }

  /* ------------------------------------------------------------------
   * 5. Zugriffshelfer für Tages-/Wochendaten (Andock-Punkte für T3.3/T3.4)
   * ------------------------------------------------------------------ */

  // Liest die Tagesdaten für ein Datum. Existiert der Tag noch nicht, wird
  // eine leere Standard-Form zurückgegeben, OHNE sie zu speichern (verhindert
  // unnötiges Anwachsen von localStorage durch bloßes Anschauen eines Tages).
  function getDay(zustand, datumISO) {
    return zustand.days[datumISO] || createLeererTag();
  }

  // Schreibt Tagesdaten und speichert sofort.
  function setDay(zustand, datumISO, tagesDaten) {
    zustand.days[datumISO] = tagesDaten;
    saveState(zustand);
  }

  function getWeek(zustand, wochenSchluessel) {
    return zustand.weeks[wochenSchluessel] || createLeereWoche();
  }

  function setWeek(zustand, wochenSchluessel, wochenDaten) {
    zustand.weeks[wochenSchluessel] = wochenDaten;
    saveState(zustand);
  }

  /* ------------------------------------------------------------------
   * 6. Theme (Light/Dark)
   * ------------------------------------------------------------------ */

  var systemDarkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getSystemTheme() {
    return systemDarkQuery && systemDarkQuery.matches ? "dark" : "light";
  }

  // Löst den tatsächlich anzuzeigenden Theme-Wert auf: expliziter
  // Nutzer-Override hat Vorrang, sonst Systemeinstellung.
  function getEffectiveTheme(zustand) {
    return zustand.settings.theme === "light" || zustand.settings.theme === "dark"
      ? zustand.settings.theme
      : getSystemTheme();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Zu hellem Farbschema wechseln" : "Zu dunklem Farbschema wechseln"
      );
    }
  }

  function initTheme(zustand) {
    applyTheme(getEffectiveTheme(zustand));

    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var aktuell = getEffectiveTheme(zustand);
        zustand.settings.theme = aktuell === "dark" ? "light" : "dark";
        applyTheme(zustand.settings.theme);
        saveState(zustand);
      });
    }

    // Solange der Nutzer keinen expliziten Override gewählt hat, folgt die
    // App live der Systemeinstellung (z. B. automatischer Nachtmodus).
    if (systemDarkQuery) {
      var aufSystemwechselReagieren = function () {
        if (zustand.settings.theme !== "light" && zustand.settings.theme !== "dark") {
          applyTheme(getSystemTheme());
        }
      };
      if (systemDarkQuery.addEventListener) {
        systemDarkQuery.addEventListener("change", aufSystemwechselReagieren);
      } else if (systemDarkQuery.addListener) {
        // Safari < 14 Fallback
        systemDarkQuery.addListener(aufSystemwechselReagieren);
      }
    }
  }

  /* ------------------------------------------------------------------
   * 7. Tab-Navigation
   * ------------------------------------------------------------------ */

  var GUELTIGE_TABS = ["ernaehrung", "training", "export"];
  var tabWechselListener = [];

  // Spätere Tasks (T3.3–T3.5) können sich hier registrieren, um z. B. eine
  // Ansicht neu zu rendern, sobald sie sichtbar wird.
  function onTabChange(callback) {
    tabWechselListener.push(callback);
  }

  function switchTab(zustand, tabId) {
    if (GUELTIGE_TABS.indexOf(tabId) === -1) {
      return;
    }

    GUELTIGE_TABS.forEach(function (id) {
      var button = document.getElementById("tabbtn-" + id);
      var panel = document.getElementById("panel-" + id);
      var istAktiv = id === tabId;

      if (button) {
        button.setAttribute("aria-selected", String(istAktiv));
        button.tabIndex = istAktiv ? 0 : -1;
      }
      if (panel) {
        panel.hidden = !istAktiv;
      }
    });

    zustand.settings.aktiverTab = tabId;
    saveState(zustand);

    tabWechselListener.forEach(function (callback) {
      callback(tabId);
    });
  }

  function initTabs(zustand) {
    GUELTIGE_TABS.forEach(function (id) {
      var button = document.getElementById("tabbtn-" + id);
      if (button) {
        button.addEventListener("click", function () {
          switchTab(zustand, id);
        });
      }
    });

    // Pfeiltasten-Navigation zwischen Tabs (Tastatur-Bedienbarkeit, ARIA-Tab-Pattern)
    var tabNav = document.querySelector(".tab-nav");
    if (tabNav) {
      tabNav.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
          return;
        }
        var aktuellerIndex = GUELTIGE_TABS.indexOf(zustand.settings.aktiverTab);
        var richtung = event.key === "ArrowRight" ? 1 : -1;
        var naechsterIndex = (aktuellerIndex + richtung + GUELTIGE_TABS.length) % GUELTIGE_TABS.length;
        var naechsteId = GUELTIGE_TABS[naechsterIndex];
        switchTab(zustand, naechsteId);
        var naechsterButton = document.getElementById("tabbtn-" + naechsteId);
        if (naechsterButton) {
          naechsterButton.focus();
        }
      });
    }

    var startTab = GUELTIGE_TABS.indexOf(zustand.settings.aktiverTab) !== -1 ? zustand.settings.aktiverTab : "ernaehrung";
    switchTab(zustand, startTab);
  }

  /* ------------------------------------------------------------------
   * 8. Datumsauswahl
   * ------------------------------------------------------------------ */

  var datumWechselListener = [];

  // Spätere Tasks können sich hier registrieren, um beim Datumswechsel die
  // Ernährungs-/Trainingsansicht für den neuen Tag neu zu befüllen.
  function onDateChange(callback) {
    datumWechselListener.push(callback);
  }

  // Verdrahtet einen Tab so, dass nur der SICHTBARE Tab neu rendert: bei
  // Datumswechsel rendert er nur, wenn er gerade aktiv ist, und außerdem
  // jedes Mal, wenn auf ihn gewechselt wird (er holt dabei das aktuelle Datum
  // nach). So rendert nie ein unsichtbarer Tab, und der Start-Tab wird beim
  // ersten setSelectedDate() in initDatePicker() initial gerendert.
  function rendereNurWennSichtbar(zustand, tabId, render) {
    onDateChange(function () {
      if (zustand.settings.aktiverTab === tabId) {
        render();
      }
    });
    onTabChange(function (aktiverTabId) {
      if (aktiverTabId === tabId) {
        render();
      }
    });
  }

  function setSelectedDate(zustand, datumISO) {
    zustand.settings.ausgewaehltesDatum = datumISO;
    saveState(zustand);

    var input = document.getElementById("date-input");
    if (input) {
      input.value = datumISO;
    }
    var lesbar = document.getElementById("date-readable");
    if (lesbar) {
      lesbar.textContent = formatDateGerman(datumISO);
    }

    datumWechselListener.forEach(function (callback) {
      callback(datumISO);
    });
  }

  function initDatePicker(zustand) {
    var input = document.getElementById("date-input");
    var vorherigerButton = document.getElementById("date-prev");
    var naechsterButton = document.getElementById("date-next");
    var heuteButton = document.getElementById("date-today");

    setSelectedDate(zustand, zustand.settings.ausgewaehltesDatum);

    if (input) {
      input.addEventListener("change", function () {
        if (input.value) {
          setSelectedDate(zustand, input.value);
        }
      });
    }
    if (vorherigerButton) {
      vorherigerButton.addEventListener("click", function () {
        setSelectedDate(zustand, verschiebeTag(zustand.settings.ausgewaehltesDatum, -1));
      });
    }
    if (naechsterButton) {
      naechsterButton.addEventListener("click", function () {
        setSelectedDate(zustand, verschiebeTag(zustand.settings.ausgewaehltesDatum, 1));
      });
    }
    if (heuteButton) {
      heuteButton.addEventListener("click", function () {
        setSelectedDate(zustand, todayISO());
      });
    }
  }

  /* ------------------------------------------------------------------
   * 9. Ernährung — Logik & Rendering (T3.3)
   * ------------------------------------------------------------------ */

  // ---- 9.1 kleine Zahl-/Text-Helfer ----

  function istZahl(wert) {
    return typeof wert === "number" && isFinite(wert);
  }

  function parseFloatOderNull(wert) {
    if (wert === undefined || wert === null || wert === "") {
      return null;
    }
    var zahl = parseFloat(String(wert).replace(",", "."));
    return isFinite(zahl) ? zahl : null;
  }

  function rundeAufEineNachkommastelle(zahl) {
    return Math.round(zahl * 10) / 10;
  }

  // Deutsche Zahlendarstellung (Komma statt Punkt), ganze Zahlen ohne Nachkommastelle
  function formatZahl(zahl) {
    var gerundet = rundeAufEineNachkommastelle(zahl || 0);
    return Number.isInteger(gerundet) ? String(gerundet) : String(gerundet).replace(".", ",");
  }

  // Erzeugt eine (praktisch) eindeutige Id mit dem gegebenen Präfix
  // (z. B. "v" für Variablen-Einträge, "e" für Trainings-Einheiten).
  function neueId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function escHtml(text) {
    var ZEICHEN = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(text === null || text === undefined ? "" : text).replace(/[&<>"']/g, function (z) {
      return ZEICHEN[z];
    });
  }

  // ---- 9.2 Tages-/Wochen-Zugriff & Berechnung (Andock-Punkte für T3.5) ----

  // Liefert den Tag mit bereits normalisiertem Ernährungs-Teilschema. Liest
  // nur (persistiert nicht) — Persistenz passiert weiterhin ausschließlich
  // über setDay()/setWeek().
  function holeErnaehrungsTag(zustand, datumISO) {
    var tag = getDay(zustand, datumISO);
    tag.ernaehrung = normalisiereErnaehrungsTag(tag);
    tag.training = normalisiereTrainingsTag(tag);
    return tag;
  }

  function effektiverSlotWert(slotDef, slotZustand) {
    return {
      kcal: istZahl(slotZustand.kcalOverride) ? slotZustand.kcalOverride : slotDef.kcal,
      eiweiss: istZahl(slotZustand.eiweissOverride) ? slotZustand.eiweissOverride : slotDef.eiweiss
    };
  }

  // Tagessumme aus abgehakten festen Slots (Override falls gesetzt) + allen
  // variablen Einträgen. Wird auch vom späteren Markdown/JSON-Export (T3.5)
  // benötigt, daher öffentlich verfügbar.
  function berechneTagesSumme(tag) {
    var summe = { kcal: 0, eiweiss: 0, kh: 0, fett: 0 };

    MAHLZEITEN_SLOTS.forEach(function (slotDef) {
      var slotZustand = tag.ernaehrung.slots[slotDef.id];
      if (slotZustand && slotZustand.checked) {
        var werte = effektiverSlotWert(slotDef, slotZustand);
        summe.kcal += werte.kcal;
        summe.eiweiss += werte.eiweiss;
        summe.kh += slotDef.kh || 0;
        summe.fett += slotDef.fett || 0;
      }
    });

    tag.ernaehrung.variable.forEach(function (eintrag) {
      summe.kcal += eintrag.kcal || 0;
      summe.eiweiss += eintrag.eiweiss || 0;
      summe.kh += eintrag.kh || 0;
      summe.fett += eintrag.fett || 0;
    });

    summe.kcal = rundeAufEineNachkommastelle(summe.kcal);
    summe.eiweiss = rundeAufEineNachkommastelle(summe.eiweiss);
    summe.kh = rundeAufEineNachkommastelle(summe.kh);
    summe.fett = rundeAufEineNachkommastelle(summe.fett);
    return summe;
  }

  function holeAktuelleWoche(zustand, datumISO) {
    var schluessel = getWeekKey(datumISO);
    return { schluessel: schluessel, daten: getWeek(zustand, schluessel) };
  }

  // ---- 9.3 Zustandsänderungen (jede Funktion persistiert sofort via setDay/setWeek) ----

  function toggleSlot(zustand, datumISO, slotId) {
    var tag = holeErnaehrungsTag(zustand, datumISO);
    var slotZustand = tag.ernaehrung.slots[slotId];
    if (!slotZustand) {
      return;
    }
    slotZustand.checked = !slotZustand.checked;
    setDay(zustand, datumISO, tag);
  }

  // feld ist "kcal" oder "eiweiss". Nur für Slots in UEBERSCHREIBBARE_SLOTS
  // von der UI aus erreichbar (siehe baueMahlzeitKarteHtml).
  function setSlotOverride(zustand, datumISO, slotId, feld, rohWert) {
    var tag = holeErnaehrungsTag(zustand, datumISO);
    var slotZustand = tag.ernaehrung.slots[slotId];
    if (!slotZustand) {
      return;
    }
    var wert = parseFloatOderNull(rohWert);
    if (feld === "kcal") {
      slotZustand.kcalOverride = wert;
    } else if (feld === "eiweiss") {
      slotZustand.eiweissOverride = wert;
    }
    setDay(zustand, datumISO, tag);
  }

  function resetSlotOverride(zustand, datumISO, slotId) {
    var tag = holeErnaehrungsTag(zustand, datumISO);
    var slotZustand = tag.ernaehrung.slots[slotId];
    if (!slotZustand) {
      return;
    }
    slotZustand.kcalOverride = null;
    slotZustand.eiweissOverride = null;
    setDay(zustand, datumISO, tag);
  }

  function fuegeVariablenEintragHinzu(zustand, datumISO, eintragRoh) {
    var tag = holeErnaehrungsTag(zustand, datumISO);
    var eintrag = {
      id: neueId("v"),
      label: String(eintragRoh.label || "").trim() || "Zusatz",
      kcal: parseFloatOderNull(eintragRoh.kcal) || 0,
      eiweiss: parseFloatOderNull(eintragRoh.eiweiss) || 0,
      kh: parseFloatOderNull(eintragRoh.kh),
      fett: parseFloatOderNull(eintragRoh.fett),
      notiz: String(eintragRoh.notiz || "").trim()
    };
    tag.ernaehrung.variable.push(eintrag);
    setDay(zustand, datumISO, tag);
    return eintrag;
  }

  function entferneVariablenEintrag(zustand, datumISO, eintragId) {
    var tag = holeErnaehrungsTag(zustand, datumISO);
    tag.ernaehrung.variable = tag.ernaehrung.variable.filter(function (eintrag) {
      return eintrag.id !== eintragId;
    });
    setDay(zustand, datumISO, tag);
  }

  // Freier Abend: max. 1× pro ISO-Woche. Ist die Woche bereits an einem
  // ANDEREN Tag eingelöst, greift diese Funktion bewusst nicht (Server-seitige
  // Absicherung zusätzlich zum deaktivierten Button in der UI). Am selben Tag
  // erneut ausgelöst wirkt es als Rückgängig-Machen (Toggle).
  function toggleFreierAbend(zustand, datumISO) {
    var woche = holeAktuelleWoche(zustand, datumISO);
    var eingeloestHeute = woche.daten.freierAbend.eingeloest && woche.daten.freierAbend.datum === datumISO;
    var blockiertVonAnderemTag = woche.daten.freierAbend.eingeloest && woche.daten.freierAbend.datum !== datumISO;

    if (blockiertVonAnderemTag) {
      return false;
    }

    var tag = holeErnaehrungsTag(zustand, datumISO);
    if (eingeloestHeute) {
      woche.daten.freierAbend = { eingeloest: false, datum: null };
      tag.ernaehrung.freierAbend = false;
    } else {
      woche.daten.freierAbend = { eingeloest: true, datum: datumISO };
      tag.ernaehrung.freierAbend = true;
    }

    setWeek(zustand, woche.schluessel, woche.daten);
    setDay(zustand, datumISO, tag);
    return true;
  }

  // ---- 9.4 Bewertung für die Tagesbalken-Farben ----

  // "Nicht-überschreiten"-Ziele (kcal, KH, Fett): im Zielband = ok, spürbar
  // drüber = Warnung, deutlich drüber = kritisch.
  function bewertungObergrenze(wert, ziel) {
    if (!ziel) {
      return "status-neutral";
    }
    var verhaeltnis = wert / ziel;
    if (verhaeltnis > 1.15) {
      return "status-kritisch";
    }
    if (verhaeltnis > 1.0) {
      return "status-warnung";
    }
    if (verhaeltnis >= 0.85) {
      return "status-ok";
    }
    return "status-neutral";
  }

  // "Mindestens erreichen"-Ziel (Eiweiß): erreicht = ok, sonst neutraler Fortschritt.
  function bewertungMindestens(wert, ziel) {
    if (!ziel) {
      return "status-neutral";
    }
    return wert >= ziel ? "status-ok" : "status-neutral";
  }

  // ---- 9.5 HTML-Bausteine ----

  function baueMacroRowHtml(label, wert, ziel, einheit, bewertungsFunktion) {
    var status = bewertungsFunktion(wert, ziel);
    var breite = ziel > 0 ? Math.min(100, Math.round((wert / ziel) * 100)) : 0;
    return (
      '<div class="macro-row ' + status + '">' +
        '<div class="macro-row-head">' +
          '<span class="macro-label">' + label + "</span>" +
          '<span class="macro-value">' + formatZahl(wert) + ' <span class="macro-ziel">/ ' + formatZahl(ziel) + " " + einheit + "</span></span>" +
        "</div>" +
        '<div class="macro-track"><div class="macro-fill" style="width:' + breite + '%"></div></div>' +
      "</div>"
    );
  }

  function baueMahlzeitKarteHtml(slotDef, slotZustand) {
    var werte = effektiverSlotWert(slotDef, slotZustand);
    var istUeberschreibbar = UEBERSCHREIBBARE_SLOTS.indexOf(slotDef.id) !== -1;
    var istUeberschrieben = istZahl(slotZustand.kcalOverride) || istZahl(slotZustand.eiweissOverride);
    var overrideHtml = "";

    if (istUeberschreibbar) {
      overrideHtml =
        '<div class="mahlzeit-override">' +
          '<label class="mini-field">kcal<input type="number" class="mini-number-input" min="0" step="1" inputmode="decimal" data-slot-override="' + slotDef.id + '" data-field="kcal" value="' + werte.kcal + '"></label>' +
          '<label class="mini-field">EW g<input type="number" class="mini-number-input" min="0" step="1" inputmode="decimal" data-slot-override="' + slotDef.id + '" data-field="eiweiss" value="' + werte.eiweiss + '"></label>' +
          (istUeberschrieben
            ? '<button type="button" class="link-button" data-slot-reset="' + slotDef.id + '">Startwert (' + slotDef.kcal + ' kcal / ' + slotDef.eiweiss + " g)</button>"
            : '<span class="mahlzeit-hinweis">Realwert bei Bedarf eintragen</span>') +
        "</div>";
    }

    return (
      '<label class="mahlzeit-karte' + (slotZustand.checked ? " ist-abgehakt" : "") + '">' +
        '<input type="checkbox" class="mahlzeit-checkbox" data-slot-toggle="' + slotDef.id + '"' + (slotZustand.checked ? " checked" : "") + ">" +
        '<span class="mahlzeit-body">' +
          '<span class="mahlzeit-kopf">' +
            '<span class="mahlzeit-titel">' + escHtml(slotDef.label) + "</span>" +
            '<span class="mahlzeit-badge">' + formatZahl(werte.kcal) + " kcal · " + formatZahl(werte.eiweiss) + " g EW</span>" +
          "</span>" +
          '<span class="mahlzeit-detail">' + escHtml(slotDef.detail) + "</span>" +
          overrideHtml +
        "</span>" +
      "</label>"
    );
  }

  function baueVariableItemHtml(eintrag) {
    var extras = [];
    if (istZahl(eintrag.kh)) {
      extras.push(formatZahl(eintrag.kh) + " g KH");
    }
    if (istZahl(eintrag.fett)) {
      extras.push(formatZahl(eintrag.fett) + " g Fett");
    }
    return (
      '<li class="variable-item">' +
        '<span class="variable-info">' +
          '<span class="variable-label">' + escHtml(eintrag.label) + "</span>" +
          '<span class="variable-werte">' + formatZahl(eintrag.kcal) + " kcal · " + formatZahl(eintrag.eiweiss) + " g EW" + (extras.length ? " · " + extras.join(" · ") : "") + "</span>" +
          (eintrag.notiz ? '<span class="variable-notiz">' + escHtml(eintrag.notiz) + "</span>" : "") +
        "</span>" +
        '<button type="button" class="btn-remove" data-remove-variable="' + eintrag.id + '" aria-label="Eintrag ' + escHtml(eintrag.label) + ' entfernen">&times;</button>' +
      "</li>"
    );
  }

  function baueErnaehrungsHtml(zustand, datumISO) {
    var tag = holeErnaehrungsTag(zustand, datumISO);
    var summe = berechneTagesSumme(tag);
    var woche = holeAktuelleWoche(zustand, datumISO);

    var mahlzeitenHtml = MAHLZEITEN_SLOTS.map(function (slotDef) {
      return baueMahlzeitKarteHtml(slotDef, tag.ernaehrung.slots[slotDef.id]);
    }).join("");

    var variableListeHtml = tag.ernaehrung.variable.length
      ? '<ul class="variable-liste">' + tag.ernaehrung.variable.map(baueVariableItemHtml).join("") + "</ul>"
      : '<p class="variable-leer">Noch keine Zusatz-/Puffer-Einträge für diesen Tag.</p>';

    var eingeloestHeute = woche.daten.freierAbend.eingeloest && woche.daten.freierAbend.datum === datumISO;
    var blockiertVonAnderemTag = woche.daten.freierAbend.eingeloest && woche.daten.freierAbend.datum !== datumISO;
    var freierAbendStatusText;
    var freierAbendButtonLabel;

    if (eingeloestHeute) {
      freierAbendStatusText = "Eingelöst am " + formatDateGerman(datumISO) + ". Zähler diese Woche: 1/1.";
      freierAbendButtonLabel = "Rückgängig machen";
    } else if (blockiertVonAnderemTag) {
      freierAbendStatusText = "Bereits eingelöst am " + formatDateGerman(woche.daten.freierAbend.datum) + ". Zähler diese Woche: 1/1.";
      freierAbendButtonLabel = "Bereits genutzt";
    } else {
      freierAbendStatusText = "Noch nicht eingelöst diese Woche (KW " + woche.schluessel.slice(6) + "). Zähler: 0/1.";
      freierAbendButtonLabel = "Heute als freien Abend markieren";
    }

    return (
      '<div class="card tagesbilanz-card">' +
        '<h2 class="section-heading">Tagesbilanz</h2>' +
        '<div class="macro-bars">' +
          baueMacroRowHtml("Kalorien", summe.kcal, TAGESZIELE.kcal, "kcal", bewertungObergrenze) +
          baueMacroRowHtml("Eiweiß", summe.eiweiss, TAGESZIELE.eiweiss, "g", bewertungMindestens) +
          baueMacroRowHtml("Kohlenhydrate", summe.kh, TAGESZIELE.kh, "g", bewertungObergrenze) +
          baueMacroRowHtml("Fett", summe.fett, TAGESZIELE.fett, "g", bewertungObergrenze) +
        "</div>" +
      "</div>" +

      '<div class="mahlzeiten-grid">' + mahlzeitenHtml + "</div>" +

      '<div class="card variable-card">' +
        '<h2 class="section-heading">Zusatz / Puffer</h2>' +
        variableListeHtml +
        '<form id="variable-form" class="variable-form">' +
          '<div class="form-row">' +
            '<label class="form-field form-field-grow"><span>Bezeichnung</span><input type="text" name="label" required placeholder="z. B. Kaffee mit Milch, Pommes"></label>' +
            '<label class="form-field form-field-small"><span>kcal</span><input type="number" name="kcal" min="0" step="1" required></label>' +
            '<label class="form-field form-field-small"><span>EW (g)</span><input type="number" name="eiweiss" min="0" step="0.5" required></label>' +
          "</div>" +
          '<div class="form-row">' +
            '<label class="form-field form-field-small"><span>KH (g)</span><input type="number" name="kh" min="0" step="0.5"></label>' +
            '<label class="form-field form-field-small"><span>Fett (g)</span><input type="number" name="fett" min="0" step="0.5"></label>' +
            '<label class="form-field form-field-grow"><span>Notiz (optional)</span><input type="text" name="notiz" placeholder="z. B. freier Abend – Döner"></label>' +
            '<button type="submit" class="btn-add">Hinzufügen</button>' +
          "</div>" +
        "</form>" +
      "</div>" +

      '<div class="card freier-abend-card">' +
        '<h2 class="section-heading">Freier Abend <span class="section-hint">1×/Woche</span></h2>' +
        "<p>" + freierAbendStatusText + "</p>" +
        '<button type="button" class="pill-button' + (eingeloestHeute ? " pill-button-active" : "") + '" data-action="toggle-freier-abend"' + (blockiertVonAnderemTag ? " disabled" : "") + ">" + freierAbendButtonLabel + "</button>" +
      "</div>"
    );
  }

  // ---- 9.6 Rendering + Verdrahtung ----

  function renderErnaehrungTab(zustand, datumISO) {
    var container = document.getElementById("ernaehrung-content");
    if (!container) {
      return;
    }
    container.innerHTML = baueErnaehrungsHtml(zustand, datumISO);
  }

  // Alle Interaktionen laufen über Event-Delegation auf dem stabilen
  // Container-Element (das selbst bei jedem Rendern erhalten bleibt, nur
  // seine Kind-Elemente werden per innerHTML ersetzt) — so müssen Listener
  // nur einmal registriert werden.
  function initErnaehrung(zustand) {
    var container = document.getElementById("ernaehrung-content");
    if (!container) {
      return;
    }

    function aktuellesDatum() {
      return zustand.settings.ausgewaehltesDatum;
    }

    function neuRendern() {
      renderErnaehrungTab(zustand, aktuellesDatum());
    }

    container.addEventListener("change", function (event) {
      var toggleTarget = event.target.closest("[data-slot-toggle]");
      if (toggleTarget) {
        toggleSlot(zustand, aktuellesDatum(), toggleTarget.getAttribute("data-slot-toggle"));
        neuRendern();
        return;
      }
      var overrideTarget = event.target.closest("[data-slot-override]");
      if (overrideTarget) {
        setSlotOverride(
          zustand,
          aktuellesDatum(),
          overrideTarget.getAttribute("data-slot-override"),
          overrideTarget.getAttribute("data-field"),
          overrideTarget.value
        );
        neuRendern();
      }
    });

    container.addEventListener("click", function (event) {
      var resetTarget = event.target.closest("[data-slot-reset]");
      if (resetTarget) {
        resetSlotOverride(zustand, aktuellesDatum(), resetTarget.getAttribute("data-slot-reset"));
        neuRendern();
        return;
      }
      var removeTarget = event.target.closest("[data-remove-variable]");
      if (removeTarget) {
        entferneVariablenEintrag(zustand, aktuellesDatum(), removeTarget.getAttribute("data-remove-variable"));
        neuRendern();
        return;
      }
      var freierAbendTarget = event.target.closest('[data-action="toggle-freier-abend"]');
      if (freierAbendTarget && !freierAbendTarget.disabled) {
        toggleFreierAbend(zustand, aktuellesDatum());
        neuRendern();
      }
    });

    container.addEventListener("submit", function (event) {
      var form = event.target.closest("#variable-form");
      if (!form) {
        return;
      }
      event.preventDefault();
      var formular = new FormData(form);
      fuegeVariablenEintragHinzu(zustand, aktuellesDatum(), {
        label: formular.get("label"),
        kcal: formular.get("kcal"),
        eiweiss: formular.get("eiweiss"),
        kh: formular.get("kh"),
        fett: formular.get("fett"),
        notiz: formular.get("notiz")
      });
      neuRendern();
    });

    rendereNurWennSichtbar(zustand, "ernaehrung", neuRendern);
  }

  /* ------------------------------------------------------------------
   * 10. Training — Logik & Rendering (T3.4)
   * ------------------------------------------------------------------ */

  // ---- 10.1 kleine Helfer ----

  // Zielband-Text für eine Übungszeile ("3×6–10" bzw. der feste zielLabel bei
  // reinen Max-Übungen ohne numerisches oberes Wdh-Ende).
  function zielLabelFuer(def) {
    if (def.zielLabel) {
      return def.zielLabel;
    }
    return def.saetze + "×" + def.wdhUnten + "–" + def.wdhOben;
  }

  // ---- 10.2 Tages-Zugriff (Andock-Punkt für T3.5) ----

  // Liest den Tag mit bereits normalisiertem Trainings-Teilschema. Liest nur
  // (persistiert nicht) — analog holeErnaehrungsTag().
  function holeTrainingsTag(zustand, datumISO) {
    var tag = getDay(zustand, datumISO);
    tag.training = normalisiereTrainingsTag(tag);
    tag.ernaehrung = normalisiereErnaehrungsTag(tag);
    return tag;
  }

  // Durchsucht state.days nach dem jüngsten Datum VOR datumISO, an dem eine
  // Einheit desselben Typs geloggt wurde. Gibt {datum, einheit} oder null
  // zurück. Bei mehreren Einheiten gleichen Typs am selben Tag wird die
  // zuletzt hinzugefügte (letzter Array-Eintrag) genommen.
  function findeLetzteEinheitDesTyps(zustand, datumISO, typ) {
    var vorherigeTage = Object.keys(zustand.days)
      .filter(function (d) {
        return d < datumISO;
      })
      .sort(); // aufsteigend

    for (var i = vorherigeTage.length - 1; i >= 0; i--) {
      var tag = zustand.days[vorherigeTage[i]];
      var einheiten = tag && tag.training && Array.isArray(tag.training.einheiten) ? tag.training.einheiten : [];
      var passende = einheiten.filter(function (e) {
        return e && e.typ === typ;
      });
      if (passende.length) {
        return { datum: vorherigeTage[i], einheit: passende[passende.length - 1] };
      }
    }
    return null;
  }

  // "Letztes Gewicht" für eine Übung: max. kg der Sätze aus der zuletzt
  // geloggten Einheit desselben Typs (vor datumISO). null, falls keine
  // vorherige Einheit dieses Typs existiert oder die Übung dort kein Gewicht
  // trug.
  function findeLetztesGewicht(zustand, datumISO, typ, uebungName) {
    var gefunden = findeLetzteEinheitDesTyps(zustand, datumISO, typ);
    if (!gefunden) {
      return null;
    }
    var uebungen = Array.isArray(gefunden.einheit.uebungen) ? gefunden.einheit.uebungen : [];
    var match = uebungen.filter(function (u) {
      return u && u.name === uebungName;
    })[0];
    if (!match || !Array.isArray(match.saetze)) {
      return null;
    }
    var maxKg = null;
    match.saetze.forEach(function (satz) {
      if (satz && istZahl(satz.kg) && (maxKg === null || satz.kg > maxKg)) {
        maxKg = satz.kg;
      }
    });
    return maxKg;
  }

  // +2,5-kg-Vorschlag: greift, sobald mind. 1 Satz geloggt ist UND JEDE
  // geloggte Wiederholungszahl das obere Ziel-Wdh-Ende erreicht/übertrifft.
  // Reine Anzeige — kein Zwang, keine automatische Gewichtsänderung.
  function berechneProgressionsVorschlag(def, uebung) {
    if (!istZahl(def.wdhOben)) {
      return { vorschlag: false, neuesGewicht: null };
    }
    var geloggteSaetze = uebung.saetze.filter(function (satz) {
      return istZahl(satz.kg) && istZahl(satz.wdh);
    });
    if (!geloggteSaetze.length) {
      return { vorschlag: false, neuesGewicht: null };
    }
    var alleErreicht = geloggteSaetze.every(function (satz) {
      return satz.wdh >= def.wdhOben;
    });
    if (!alleErreicht) {
      return { vorschlag: false, neuesGewicht: null };
    }
    var hoechstesGewicht = geloggteSaetze.reduce(function (max, satz) {
      return satz.kg > max ? satz.kg : max;
    }, geloggteSaetze[0].kg);
    return { vorschlag: true, neuesGewicht: rundeAufEineNachkommastelle(hoechstesGewicht + 2.5) };
  }

  // ---- 10.3 Deload-Status (Andock-Punkt für T3.5) ----

  function wochenSeitDatum(datumISO, seitDatumISO) {
    var diffMs = isoToDate(datumISO).getTime() - isoToDate(seitDatumISO).getTime();
    return Math.floor(diffMs / (7 * 86400000));
  }

  function holeDeloadStatus(zustand, datumISO) {
    var letztesDatum = zustand.settings.deloadLetztesDatum || null;
    var wochenSeit = letztesDatum ? wochenSeitDatum(datumISO, letztesDatum) : null;
    var erinnerungAktiv = wochenSeit !== null && wochenSeit >= DELOAD_INTERVALL_WOCHEN.min;
    var statusClass;
    var text;

    if (letztesDatum === null) {
      statusClass = "status-neutral";
      text = "Noch kein Deload erfasst — Zähler startet, sobald einer markiert wird.";
    } else if (wochenSeit < 0) {
      // Betrachtetes Datum liegt VOR dem letzten Deload — „Wochen seit" ist hier
      // sinnlos; neutral anzeigen statt „vor -N Wochen".
      statusClass = "status-neutral";
      text = "Letzter Deload: " + formatDateGerman(letztesDatum) + " (nach diesem Tag).";
    } else {
      text =
        "Letzter Deload: " +
        formatDateGerman(letztesDatum) +
        " · vor " +
        wochenSeit +
        (wochenSeit === 1 ? " Woche." : " Wochen.");
      if (wochenSeit >= DELOAD_INTERVALL_WOCHEN.max) {
        statusClass = "status-kritisch";
      } else if (wochenSeit >= DELOAD_INTERVALL_WOCHEN.min) {
        statusClass = "status-warnung";
      } else {
        statusClass = "status-ok";
      }
    }

    return { letztesDatum: letztesDatum, wochenSeit: wochenSeit, erinnerungAktiv: erinnerungAktiv, statusClass: statusClass, text: text };
  }

  // Markiert HEUTE als letzten Deload (nicht das evtl. weit zurück-/vorliegende
  // aktuell gewählte Anzeigedatum) — passend zum Button-Label „Deload heute
  // markieren". So bleibt deloadLetztesDatum stets ≤ heute.
  function markiereDeloadHeute(zustand) {
    zustand.settings.deloadLetztesDatum = todayISO();
    saveState(zustand);
  }

  // ---- 10.4 Zustandsänderungen (jede Funktion persistiert sofort via setDay) ----

  // Legt eine neue Einheit des gewählten Typs an. Bei Kraft-Einheiten werden
  // alle Satz-kg-Felder mit dem "letzten Gewicht" (falls vorhanden)
  // vorbefüllt — der Nutzer kann das jederzeit überschreiben.
  function fuegeEinheitHinzu(zustand, datumISO, typ) {
    if (TRAININGS_EINHEITEN_TYPEN.indexOf(typ) === -1) {
      return null;
    }
    var tag = holeTrainingsTag(zustand, datumISO);
    var einheit = normalisiereEinheit({ typ: typ, id: neueId("e") });

    if (KRAFT_UEBUNGEN[typ]) {
      einheit.uebungen.forEach(function (uebung) {
        var letztesGewicht = findeLetztesGewicht(zustand, datumISO, typ, uebung.name);
        if (letztesGewicht !== null) {
          uebung.saetze.forEach(function (satz) {
            satz.kg = letztesGewicht;
          });
        }
      });
    }

    tag.training.einheiten.push(einheit);
    setDay(zustand, datumISO, tag);
    return einheit;
  }

  function entferneEinheit(zustand, datumISO, einheitId) {
    var tag = holeTrainingsTag(zustand, datumISO);
    tag.training.einheiten = tag.training.einheiten.filter(function (einheit) {
      return einheit.id !== einheitId;
    });
    setDay(zustand, datumISO, tag);
  }

  function findeEinheit(tag, einheitId) {
    return tag.training.einheiten.filter(function (einheit) {
      return einheit.id === einheitId;
    })[0];
  }

  // feld ist "kg" oder "wdh". kg erlaubt Nachkommastellen, wdh wird auf ganze
  // Zahlen gerundet.
  function setKraftSatz(zustand, datumISO, einheitId, uebungName, satzIndex, feld, rohWert) {
    var tag = holeTrainingsTag(zustand, datumISO);
    var einheit = findeEinheit(tag, einheitId);
    if (!einheit || !Array.isArray(einheit.uebungen)) {
      return;
    }
    var uebung = einheit.uebungen.filter(function (u) {
      return u.name === uebungName;
    })[0];
    if (!uebung || !uebung.saetze[satzIndex]) {
      return;
    }
    var wert = parseFloatOderNull(rohWert);
    if (feld === "kg") {
      uebung.saetze[satzIndex].kg = wert;
    } else if (feld === "wdh") {
      uebung.saetze[satzIndex].wdh = wert !== null ? Math.round(wert) : null;
    }
    setDay(zustand, datumISO, tag);
  }

  // feld ist "km" | "zeitMin" | "puls" | "zone".
  function setLaufFeld(zustand, datumISO, einheitId, feld, rohWert) {
    var tag = holeTrainingsTag(zustand, datumISO);
    var einheit = findeEinheit(tag, einheitId);
    if (!einheit || einheit.typ !== "Lauf") {
      return;
    }
    if (feld === "zone") {
      einheit.lauf.zone = String(rohWert || "");
    } else if (feld === "km" || feld === "zeitMin" || feld === "puls") {
      einheit.lauf[feld] = parseFloatOderNull(rohWert);
    }
    setDay(zustand, datumISO, tag);
  }

  // feld ist "technik" | "runden" | "fruehAbgeklopft".
  function setBjjFeld(zustand, datumISO, einheitId, feld, rohWert) {
    var tag = holeTrainingsTag(zustand, datumISO);
    var einheit = findeEinheit(tag, einheitId);
    if (!einheit || einheit.typ !== "BJJ") {
      return;
    }
    if (feld === "technik") {
      einheit.bjj.technik = String(rohWert || "").trim();
    } else if (feld === "runden") {
      einheit.bjj.runden = parseFloatOderNull(rohWert);
    } else if (feld === "fruehAbgeklopft") {
      einheit.bjj.fruehAbgeklopft = !!rohWert;
    }
    setDay(zustand, datumISO, tag);
  }

  function setEinheitNotiz(zustand, datumISO, einheitId, rohWert) {
    var tag = holeTrainingsTag(zustand, datumISO);
    var einheit = findeEinheit(tag, einheitId);
    if (!einheit) {
      return;
    }
    einheit.notiz = String(rohWert || "").trim();
    setDay(zustand, datumISO, tag);
  }

  // ---- 10.5 HTML-Bausteine ----

  function baueSatzFeldHtml(einheitId, uebungName, satzIndex, satz) {
    var uebungAttr = escHtml(uebungName);
    return (
      '<span class="satz-feld">' +
        '<span class="satz-nr">S' + (satzIndex + 1) + "</span>" +
        '<input type="number" class="mini-number-input" min="0" step="0.5" inputmode="decimal" placeholder="kg" ' +
          'data-kraft-satz="' + einheitId + '" data-uebung="' + uebungAttr + '" data-index="' + satzIndex + '" data-feld="kg" ' +
          'value="' + (istZahl(satz.kg) ? satz.kg : "") + '" aria-label="' + uebungAttr + " Satz " + (satzIndex + 1) + ' kg">' +
        '<span class="satz-mal" aria-hidden="true">×</span>' +
        '<input type="number" class="mini-number-input" min="0" step="1" inputmode="numeric" placeholder="Wdh" ' +
          'data-kraft-satz="' + einheitId + '" data-uebung="' + uebungAttr + '" data-index="' + satzIndex + '" data-feld="wdh" ' +
          'value="' + (istZahl(satz.wdh) ? satz.wdh : "") + '" aria-label="' + uebungAttr + " Satz " + (satzIndex + 1) + ' Wiederholungen">' +
      "</span>"
    );
  }

  function baueUebungZeileHtml(zustand, datumISO, typ, einheitId, uebung) {
    var def = KRAFT_UEBUNGEN[typ].filter(function (d) {
      return d.name === uebung.name;
    })[0];
    if (!def) {
      return "";
    }
    var letztesGewicht = findeLetztesGewicht(zustand, datumISO, typ, uebung.name);
    var vorschlag = berechneProgressionsVorschlag(def, uebung);
    var saetzeHtml = uebung.saetze
      .map(function (satz, index) {
        return baueSatzFeldHtml(einheitId, uebung.name, index, satz);
      })
      .join("");

    return (
      '<li class="uebung-row">' +
        '<div class="uebung-kopf">' +
          '<span class="uebung-name">' + escHtml(uebung.name) + "</span>" +
          '<span class="uebung-ziel">Ziel ' + zielLabelFuer(def) + "</span>" +
        "</div>" +
        (letztesGewicht !== null
          ? '<p class="uebung-hinweis">zuletzt: ' + formatZahl(letztesGewicht) + " kg</p>"
          : "") +
        '<div class="satz-inputs">' + saetzeHtml + "</div>" +
        (vorschlag.vorschlag
          ? '<p class="uebung-vorschlag">✔ nächstes Mal +2,5 kg (auf ' + formatZahl(vorschlag.neuesGewicht) + " kg)</p>"
          : "") +
      "</li>"
    );
  }

  function baueKraftEinheitHtml(zustand, datumISO, einheit) {
    var zeilenHtml = einheit.uebungen
      .map(function (uebung) {
        return baueUebungZeileHtml(zustand, datumISO, einheit.typ, einheit.id, uebung);
      })
      .join("");
    return '<ul class="uebungen-liste">' + zeilenHtml + "</ul>";
  }

  function baueLaufEinheitHtml(einheit) {
    var lauf = einheit.lauf;
    var zonenOptionenHtml = HF_ZONEN.map(function (zone) {
      return (
        '<option value="' + zone.value + '"' + (lauf.zone === zone.value ? " selected" : "") + ">" +
          escHtml(zone.label) +
        "</option>"
      );
    }).join("");

    return (
      '<div class="form-row">' +
        '<label class="form-field form-field-small"><span>km</span>' +
          '<input type="number" min="0" step="0.1" inputmode="decimal" data-lauf-feld="km" data-einheit="' + einheit.id + '" value="' + (istZahl(lauf.km) ? lauf.km : "") + '"></label>' +
        '<label class="form-field form-field-small"><span>Zeit (min)</span>' +
          '<input type="number" min="0" step="1" inputmode="numeric" data-lauf-feld="zeitMin" data-einheit="' + einheit.id + '" value="' + (istZahl(lauf.zeitMin) ? lauf.zeitMin : "") + '"></label>' +
        '<label class="form-field form-field-small"><span>Ø-Puls</span>' +
          '<input type="number" min="0" step="1" inputmode="numeric" data-lauf-feld="puls" data-einheit="' + einheit.id + '" value="' + (istZahl(lauf.puls) ? lauf.puls : "") + '"></label>' +
        '<label class="form-field form-field-grow"><span>HF-Zone</span>' +
          '<select data-lauf-feld="zone" data-einheit="' + einheit.id + '"><option value="">– wählen –</option>' + zonenOptionenHtml + "</select></label>" +
      "</div>"
    );
  }

  function baueBjjEinheitHtml(einheit) {
    var bjj = einheit.bjj;
    return (
      '<div class="form-row">' +
        '<label class="form-field form-field-grow"><span>Technik-Fokus</span>' +
          '<input type="text" data-bjj-feld="technik" data-einheit="' + einheit.id + '" value="' + escHtml(bjj.technik) + '" placeholder="z. B. Guard-Pass"></label>' +
        '<label class="form-field form-field-small"><span>Runden</span>' +
          '<input type="number" min="0" step="1" inputmode="numeric" data-bjj-feld="runden" data-einheit="' + einheit.id + '" value="' + (istZahl(bjj.runden) ? bjj.runden : "") + '"></label>' +
      "</div>" +
      '<label class="checkbox-field">' +
        '<input type="checkbox" data-bjj-feld="fruehAbgeklopft" data-einheit="' + einheit.id + '"' + (bjj.fruehAbgeklopft ? " checked" : "") + ">" +
        "Früh abgeklopft (keine Ego-Zwickmühle)?" +
      "</label>"
    );
  }

  function baueEinheitKarteHtml(zustand, datumISO, einheit) {
    var koerperHtml;
    if (KRAFT_UEBUNGEN[einheit.typ]) {
      koerperHtml = baueKraftEinheitHtml(zustand, datumISO, einheit);
    } else if (einheit.typ === "Lauf") {
      koerperHtml = baueLaufEinheitHtml(einheit);
    } else {
      koerperHtml = baueBjjEinheitHtml(einheit);
    }

    return (
      '<div class="card einheit-karte">' +
        '<div class="einheit-kopf">' +
          '<span class="einheit-typ-badge">' + escHtml(einheit.typ) + "</span>" +
          '<button type="button" class="btn-remove" data-remove-einheit="' + einheit.id + '" aria-label="' + escHtml(einheit.typ) + '-Einheit entfernen">&times;</button>' +
        "</div>" +
        koerperHtml +
        '<label class="form-field form-field-grow einheit-notiz-feld"><span>Notiz' + (einheit.typ === "Lauf" ? " / Gefühl" : "") + "</span>" +
          '<input type="text" data-einheit-notiz="' + einheit.id + '" value="' + escHtml(einheit.notiz) + '" placeholder="optional"></label>' +
      "</div>"
    );
  }

  function baueTrainingsHtml(zustand, datumISO) {
    var tag = holeTrainingsTag(zustand, datumISO);
    var deload = holeDeloadStatus(zustand, datumISO);

    var einheitenHtml = tag.training.einheiten.length
      ? tag.training.einheiten
          .map(function (einheit) {
            return baueEinheitKarteHtml(zustand, datumISO, einheit);
          })
          .join("")
      : '<p class="einheiten-leer">Noch keine Einheit für diesen Tag geloggt.</p>';

    var typOptionenHtml = TRAININGS_EINHEITEN_TYPEN.map(function (typ) {
      return '<option value="' + escHtml(typ) + '">' + escHtml(typ) + "</option>";
    }).join("");

    return (
      '<div class="card neue-einheit-card">' +
        '<h2 class="section-heading">Einheit hinzufügen</h2>' +
        '<form id="einheit-form" class="einheit-form">' +
          '<label class="form-field form-field-grow"><span>Typ</span><select name="typ">' + typOptionenHtml + "</select></label>" +
          '<button type="submit" class="btn-add">Hinzufügen</button>' +
        "</form>" +
      "</div>" +

      '<div class="einheiten-liste">' + einheitenHtml + "</div>" +

      '<div class="card deload-card">' +
        '<h2 class="section-heading">Deload <span class="section-hint">alle 8–10 Wochen</span></h2>' +
        '<p class="deload-status ' + deload.statusClass + '">' + deload.text + "</p>" +
        (deload.erinnerungAktiv
          ? '<p class="deload-erinnerung">Zeit für einen Deload — Gewicht auf ~70&nbsp;%, Ausführung locker (3–4 RIR).</p>'
          : "") +
        '<button type="button" class="pill-button" data-action="deload-markieren">Deload heute markieren</button>' +
      "</div>"
    );
  }

  // ---- 10.6 Rendering + Verdrahtung ----

  function renderTrainingTab(zustand, datumISO) {
    var container = document.getElementById("training-content");
    if (!container) {
      return;
    }
    container.innerHTML = baueTrainingsHtml(zustand, datumISO);
  }

  // Event-Delegation auf dem stabilen Container — analog initErnaehrung().
  function initTraining(zustand) {
    var container = document.getElementById("training-content");
    if (!container) {
      return;
    }

    function aktuellesDatum() {
      return zustand.settings.ausgewaehltesDatum;
    }

    function neuRendern() {
      renderTrainingTab(zustand, aktuellesDatum());
    }

    container.addEventListener("change", function (event) {
      var kraftSatzTarget = event.target.closest("[data-kraft-satz]");
      if (kraftSatzTarget) {
        setKraftSatz(
          zustand,
          aktuellesDatum(),
          kraftSatzTarget.getAttribute("data-kraft-satz"),
          kraftSatzTarget.getAttribute("data-uebung"),
          parseInt(kraftSatzTarget.getAttribute("data-index"), 10),
          kraftSatzTarget.getAttribute("data-feld"),
          kraftSatzTarget.value
        );
        neuRendern();
        return;
      }

      var laufTarget = event.target.closest("[data-lauf-feld]");
      if (laufTarget) {
        setLaufFeld(
          zustand,
          aktuellesDatum(),
          laufTarget.getAttribute("data-einheit"),
          laufTarget.getAttribute("data-lauf-feld"),
          laufTarget.value
        );
        neuRendern();
        return;
      }

      var bjjTarget = event.target.closest("[data-bjj-feld]");
      if (bjjTarget) {
        var feld = bjjTarget.getAttribute("data-bjj-feld");
        var rohWert = feld === "fruehAbgeklopft" ? bjjTarget.checked : bjjTarget.value;
        setBjjFeld(zustand, aktuellesDatum(), bjjTarget.getAttribute("data-einheit"), feld, rohWert);
        neuRendern();
        return;
      }

      var notizTarget = event.target.closest("[data-einheit-notiz]");
      if (notizTarget) {
        setEinheitNotiz(zustand, aktuellesDatum(), notizTarget.getAttribute("data-einheit-notiz"), notizTarget.value);
      }
    });

    container.addEventListener("click", function (event) {
      var removeTarget = event.target.closest("[data-remove-einheit]");
      if (removeTarget) {
        entferneEinheit(zustand, aktuellesDatum(), removeTarget.getAttribute("data-remove-einheit"));
        neuRendern();
        return;
      }
      var deloadTarget = event.target.closest('[data-action="deload-markieren"]');
      if (deloadTarget) {
        markiereDeloadHeute(zustand);
        neuRendern();
      }
    });

    container.addEventListener("submit", function (event) {
      var form = event.target.closest("#einheit-form");
      if (!form) {
        return;
      }
      event.preventDefault();
      var typ = new FormData(form).get("typ");
      fuegeEinheitHinzu(zustand, aktuellesDatum(), typ);
      neuRendern();
    });

    rendereNurWennSichtbar(zustand, "training", neuRendern);
  }

  /* ------------------------------------------------------------------
   * 11. Export — Logik & Rendering (T3.5)
   * ------------------------------------------------------------------
   * Baut Markdown (Format = docs/logs/ernaehrung + docs/logs/training
   * Vorlagen) und JSON aus den bestehenden Ernährungs-/Trainings-Andock-
   * Punkten (holeErnaehrungsTag, berechneTagesSumme, holeAktuelleWoche,
   * holeTrainingsTag, berechneProgressionsVorschlag, holeDeloadStatus).
   * Alle baue*Markdown/baueExportJson-Funktionen sind reine Funktionen
   * (zustand, datumISO) → String — kein DOM-Zugriff, damit sie ohne Browser
   * testbar sind (siehe scratchpad/verify-t35.js).
   * ------------------------------------------------------------------ */

  // ---- 11.1 Markdown-Text-Helfer ----

  // Neutralisiert Zeilenumbrüche (→ Leerzeichen) und Pipe-Zeichen (→ "\|",
  // gültiges GFM-Escape) in Nutzertext, damit er gefahrlos in eine
  // Markdown-Tabellenzelle passt. Im Gegensatz zu escHtml() wird hier NICHT
  // HTML-escaped — das erzeugte Dokument ist Klartext-Markdown, kein HTML.
  function mdZelle(text) {
    var wert = text === null || text === undefined ? "" : String(text);
    wert = wert.replace(/\r\n|\r|\n/g, " ");
    wert = wert.replace(/\|/g, "\\|");
    return wert.trim();
  }

  function markdownUeberschrift(ebene) {
    return new Array(Math.max(1, ebene) + 1).join("#");
  }

  // Feste Anzeige-Labels je Slot fürs Markdown, exakt wie in
  // docs/logs/ernaehrung/_vorlage.md ("1 Frühstück", "2 · 11 Uhr", …). Index
  // entspricht der Reihenfolge in MAHLZEITEN_SLOTS.
  var EXPORT_SLOT_LABELS = ["1 Frühstück", "2 · 11 Uhr", "3 Mensa", "4 Abend"];

  // Montag (lokal, Mo=Wochenstart) der ISO-Woche, in der datumISO liegt.
  function montagDerIsoWoche(datumISO) {
    var d = isoToDate(datumISO);
    var tagNr = (d.getDay() + 6) % 7; // Montag = 0 … Sonntag = 6
    return verschiebeTag(datumISO, -tagNr);
  }

  // Ein Tag "hat Daten", wenn irgendetwas eingetragen wurde — steuert, ob der
  // Wochenexport den vollen Block oder nur "keine Daten" rendert.
  function tagHatExportDaten(tag) {
    var slotAbgehakt = MAHLZEITEN_SLOTS.some(function (slotDef) {
      var slotZustand = tag.ernaehrung.slots[slotDef.id];
      return slotZustand && slotZustand.checked;
    });
    return (
      slotAbgehakt ||
      tag.ernaehrung.variable.length > 0 ||
      tag.ernaehrung.freierAbend ||
      tag.training.einheiten.length > 0
    );
  }

  // ---- 11.2 Ernährungs-Abschnitt (Markdown) ----

  // Notiz-Zelle für einen variablen Eintrag: KH/Fett (falls vorhanden) +
  // freie Notiz, zusammengeführt in eine Tabellenzelle.
  function baueVariableNotizZelle(eintrag) {
    var teile = [];
    if (istZahl(eintrag.kh)) {
      teile.push(formatZahl(eintrag.kh) + " g KH");
    }
    if (istZahl(eintrag.fett)) {
      teile.push(formatZahl(eintrag.fett) + " g Fett");
    }
    if (eintrag.notiz) {
      teile.push(eintrag.notiz);
    }
    return mdZelle(teile.join(" · "));
  }

  // Baut den "## Ernährung"-Abschnitt (Tages-Tabelle im Format der
  // Ernährungs-Vorlage + Tagessumme + Freier-Abend-Marker der Woche).
  // basisEbene = Überschriften-Ebene (2 im Tages-, 3 im Wochenexport).
  function baueErnaehrungsAbschnittMarkdown(zustand, datumISO, tag, basisEbene) {
    var summe = berechneTagesSumme(tag);
    var woche = holeAktuelleWoche(zustand, datumISO);

    var slotZeilen = MAHLZEITEN_SLOTS.map(function (slotDef, index) {
      var slotZustand = tag.ernaehrung.slots[slotDef.id];
      var werte = effektiverSlotWert(slotDef, slotZustand);
      return (
        "| " + EXPORT_SLOT_LABELS[index] +
        " | " + (slotZustand.checked ? "☑" : "☐") +
        " | " + formatZahl(werte.kcal) +
        " | " + formatZahl(werte.eiweiss) +
        " | |"
      );
    });

    var variableZeilen = tag.ernaehrung.variable.map(function (eintrag) {
      return (
        "| Zusatz/Puffer: " + mdZelle(eintrag.label) +
        " | ☑ | " + formatZahl(eintrag.kcal) +
        " | " + formatZahl(eintrag.eiweiss) +
        " | " + baueVariableNotizZelle(eintrag) + " |"
      );
    });

    var gesamtZeile =
      "| **Tag gesamt** | | **" + formatZahl(summe.kcal) + "** | **" + formatZahl(summe.eiweiss) +
      "** | Ziel " + formatZahl(TAGESZIELE.kcal) + " / " + formatZahl(TAGESZIELE.eiweiss) + " |";

    var tabelle =
      "| Slot | ☑ | kcal | EW | Notiz |\n" +
      "|---|---|---|---|---|\n" +
      slotZeilen.concat(variableZeilen).join("\n") + "\n" +
      gesamtZeile + "\n\n";

    var eingeloest = woche.daten.freierAbend.eingeloest;
    var freierAbendZeile =
      "**Freier Abend diese Woche (1×):** " +
      (eingeloest
        ? "☑ eingelöst am " + formatDateGerman(woche.daten.freierAbend.datum)
        : "☐ noch nicht eingelöst") +
      "\n\n";

    return markdownUeberschrift(basisEbene) + " Ernährung\n\n" + tabelle + freierAbendZeile;
  }

  // ---- 11.3 Trainings-Abschnitt (Markdown) ----

  // "kg×Wdh" (oder Platzhalter) für eine einzelne Satz-Zelle.
  function baueSatzZelleMarkdown(satz) {
    if (!satz || (!istZahl(satz.kg) && !istZahl(satz.wdh))) {
      return "—";
    }
    var kgText = istZahl(satz.kg) ? formatZahl(satz.kg) : "?";
    var wdhText = istZahl(satz.wdh) ? formatZahl(satz.wdh) : "?";
    return kgText + "×" + wdhText;
  }

  // Kraft-Einheit als Tabelle im Format der Trainings-Vorlage (Übung · Ziel
  // Sätze×Wdh · Satz-kg×Wdh je Satz · "+2,5 kg?"-Spalte).
  function baueKraftEinheitMarkdown(zustand, datumISO, einheit, ebene) {
    var maxSaetze = einheit.uebungen.reduce(function (max, uebung) {
      return Math.max(max, uebung.saetze.length);
    }, 0);

    var satzSpalten = [];
    for (var i = 0; i < maxSaetze; i++) {
      satzSpalten.push("Satz " + (i + 1) + (i === 0 ? " (kg×Wdh)" : ""));
    }

    var kopfZeile = "| Übung | Ziel Sätze×Wdh | " + satzSpalten.join(" | ") + " | +2,5 kg nächstes Mal? |";
    // Trenner-Zeile: 2 Fixspalten (Übung, Ziel) + je Satzspalte + 1 Vorschlagsspalte.
    var trennerZeile = "|---|---|" + satzSpalten.map(function () { return "---|"; }).join("") + "---|";

    var zeilen = einheit.uebungen.map(function (uebung) {
      var def = KRAFT_UEBUNGEN[einheit.typ].filter(function (d) {
        return d.name === uebung.name;
      })[0];
      var satzZellen = [];
      for (var s = 0; s < maxSaetze; s++) {
        satzZellen.push(baueSatzZelleMarkdown(uebung.saetze[s]));
      }
      var vorschlag = def ? berechneProgressionsVorschlag(def, uebung) : { vorschlag: false, neuesGewicht: null };
      var vorschlagZelle = vorschlag.vorschlag
        ? "☑ +2,5 kg → " + formatZahl(vorschlag.neuesGewicht) + " kg"
        : "☐";
      return (
        "| " + mdZelle(uebung.name) +
        " | " + (def ? mdZelle(zielLabelFuer(def)) : "") +
        " | " + satzZellen.join(" | ") +
        " | " + vorschlagZelle + " |"
      );
    });

    return (
      markdownUeberschrift(ebene) + " " + einheit.typ + "\n\n" +
      kopfZeile + "\n" + trennerZeile + "\n" + zeilen.join("\n") + "\n\n" +
      "Notiz: " + (einheit.notiz ? mdZelle(einheit.notiz) : "—") + "\n\n"
    );
  }

  function baueLaufEinheitMarkdown(einheit, ebene) {
    var lauf = einheit.lauf;
    return (
      markdownUeberschrift(ebene) + " Lauf\n\n" +
      "- Strecke/Zeit: " + (istZahl(lauf.km) ? formatZahl(lauf.km) : "___") +
      " km in " + (istZahl(lauf.zeitMin) ? formatZahl(lauf.zeitMin) : "___") +
      " min · Ø-Puls: " + (istZahl(lauf.puls) ? formatZahl(lauf.puls) : "___") +
      " bpm · HF-Zone: " + (lauf.zone || "___") +
      " · Gefühl: " + (einheit.notiz ? mdZelle(einheit.notiz) : "___") + "\n\n"
    );
  }

  function baueBjjEinheitMarkdown(einheit, ebene) {
    var bjj = einheit.bjj;
    return (
      markdownUeberschrift(ebene) + " BJJ\n\n" +
      "- Technik-Fokus: " + (bjj.technik ? mdZelle(bjj.technik) : "___") + "\n" +
      "- Rollen (Runden): " + (istZahl(bjj.runden) ? formatZahl(bjj.runden) : "___") +
      " · früh abgeklopft, keine Ego-Zwickmühle? " + (bjj.fruehAbgeklopft ? "☑" : "☐") + "\n" +
      "- Notiz: " + (einheit.notiz ? mdZelle(einheit.notiz) : "___") + "\n\n"
    );
  }

  function baueEinheitMarkdown(zustand, datumISO, einheit, ebene) {
    if (KRAFT_UEBUNGEN[einheit.typ]) {
      return baueKraftEinheitMarkdown(zustand, datumISO, einheit, ebene);
    }
    if (einheit.typ === "Lauf") {
      return baueLaufEinheitMarkdown(einheit, ebene);
    }
    return baueBjjEinheitMarkdown(einheit, ebene);
  }

  // Baut den "## Training"-Abschnitt (alle Einheiten des Tages + Deload-Hinweis).
  function baueTrainingsAbschnittMarkdown(zustand, datumISO, tag, basisEbene) {
    var ueberschrift = markdownUeberschrift(basisEbene) + " Training\n\n";
    var deload = holeDeloadStatus(zustand, datumISO);
    var deloadBlock =
      markdownUeberschrift(basisEbene + 1) + " Deload\n\n" +
      "- " + deload.text + (deload.erinnerungAktiv ? " ⚠ Deload fällig (8–10-Wochen-Intervall)." : "") + "\n\n";

    if (!tag.training.einheiten.length) {
      return ueberschrift + "_Keine Einheit geloggt._\n\n" + deloadBlock;
    }

    var bloecke = tag.training.einheiten
      .map(function (einheit) {
        return baueEinheitMarkdown(zustand, datumISO, einheit, basisEbene + 1);
      })
      .join("");

    return ueberschrift + bloecke + deloadBlock;
  }

  // ---- 11.4 Tages-/Wochen-Markdown (öffentliche Andock-Punkte) ----

  // Vollständiges Markdown-Dokument für EINEN Tag (Ernährung + Training),
  // formatkompatibel zu docs/logs/ernaehrung + docs/logs/training.
  function baueTagesMarkdown(zustand, datumISO) {
    var tag = holeErnaehrungsTag(zustand, datumISO); // normalisiert Ernährung UND Training
    var kopf = "# Formkurve — Tagesexport\n\n**Datum:** " + formatDateGerman(datumISO) + " (" + datumISO + ")\n\n";
    return (
      kopf +
      baueErnaehrungsAbschnittMarkdown(zustand, datumISO, tag, 2) +
      baueTrainingsAbschnittMarkdown(zustand, datumISO, tag, 2)
    );
  }

  // Vollständiges Markdown-Dokument für die ISO-Woche von datumISO (Mo–So),
  // je Tag ein Ernährungs-/Trainings-Block; leere Tage kompakt als "—".
  function baueWochenMarkdown(zustand, datumISO) {
    var woche = holeAktuelleWoche(zustand, datumISO);
    var montag = montagDerIsoWoche(datumISO);
    var schluesselTeile = woche.schluessel.split("-W");
    var jahr = schluesselTeile[0];
    var kwNr = schluesselTeile[1];
    var eingeloest = woche.daten.freierAbend.eingeloest;

    var kopf =
      "# Formkurve — Wochenexport KW" + kwNr + " / " + jahr + "\n\n" +
      "**Ziel/Tag:** " + formatZahl(TAGESZIELE.kcal) + " kcal / " + formatZahl(TAGESZIELE.eiweiss) +
      " g EW / " + formatZahl(TAGESZIELE.kh) + " g KH / " + formatZahl(TAGESZIELE.fett) + " g Fett\n\n" +
      "**Freier Abend diese Woche (1×):** " +
      (eingeloest ? "☑ eingelöst am " + formatDateGerman(woche.daten.freierAbend.datum) : "☐ noch nicht eingelöst") +
      "\n\n---\n\n";

    var tageMarkdown = "";
    for (var i = 0; i < 7; i++) {
      var tagISO = verschiebeTag(montag, i);
      var tag = holeErnaehrungsTag(zustand, tagISO);
      tageMarkdown += "## " + formatDateGerman(tagISO) + "\n\n";
      if (tagHatExportDaten(tag)) {
        tageMarkdown +=
          baueErnaehrungsAbschnittMarkdown(zustand, tagISO, tag, 3) +
          baueTrainingsAbschnittMarkdown(zustand, tagISO, tag, 3);
      } else {
        tageMarkdown += "_Keine Daten erfasst._\n\n---\n\n";
      }
    }

    return kopf + tageMarkdown;
  }

  // ---- 11.5 JSON-Export ----

  // Strukturierter, wieder-einlesbarer JSON-Auszug für Tag oder Woche.
  // modus: "tag" (Default) oder "woche".
  function baueExportJson(zustand, datumISO, modus) {
    if (modus === "woche") {
      var woche = holeAktuelleWoche(zustand, datumISO);
      var montag = montagDerIsoWoche(datumISO);
      var tage = {};
      for (var i = 0; i < 7; i++) {
        var tagISO = verschiebeTag(montag, i);
        var tagWoche = holeErnaehrungsTag(zustand, tagISO);
        tage[tagISO] = {
          ernaehrung: tagWoche.ernaehrung,
          ernaehrungSumme: berechneTagesSumme(tagWoche),
          training: tagWoche.training
        };
      }
      return JSON.stringify(
        {
          typ: "woche",
          wochenSchluessel: woche.schluessel,
          ziel: TAGESZIELE,
          freierAbend: woche.daten.freierAbend,
          tage: tage
        },
        null,
        2
      );
    }

    var tagTag = holeErnaehrungsTag(zustand, datumISO);
    return JSON.stringify(
      {
        typ: "tag",
        datum: datumISO,
        ziel: TAGESZIELE,
        ernaehrung: tagTag.ernaehrung,
        ernaehrungSumme: berechneTagesSumme(tagTag),
        training: tagTag.training,
        deload: holeDeloadStatus(zustand, datumISO)
      },
      null,
      2
    );
  }

  // ---- 11.6 Dateiname + Download-Auslösung ----

  function baueExportDateiname(zustand, datumISO, zeitraum, format) {
    var endung = format === "json" ? "json" : "md";
    if (zeitraum === "woche") {
      return "formkurve-" + getWeekKey(datumISO) + "." + endung;
    }
    return "formkurve-" + datumISO + "." + endung;
  }

  // Erzeugt einen Blob, hängt einen unsichtbaren <a download> an, klickt ihn
  // programmatisch und gibt die Object-URL danach wieder frei. Kein externer
  // Request — alles bleibt im Browser.
  function loeseExportDownloadAus(inhalt, dateiname, mimeType) {
    var blob = new Blob([inhalt], { type: mimeType + ";charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = dateiname;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    // Erst NACH dem Klick freigeben, damit der Download sicher gestartet ist.
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 0);
  }

  function exportInhaltFuer(zustand, datumISO, zeitraum, format) {
    if (format === "json") {
      return baueExportJson(zustand, datumISO, zeitraum);
    }
    return zeitraum === "woche" ? baueWochenMarkdown(zustand, datumISO) : baueTagesMarkdown(zustand, datumISO);
  }

  // ---- 11.7 UI-Zustand + HTML-Bausteine ----

  // Rein UI-seitige Auswahl (nicht persistiert) — welcher Zeitraum/welches
  // Format aktuell im Export-Formular gewählt ist, plus Vorschau-Sichtbarkeit.
  var exportAuswahl = { zeitraum: "tag", format: "markdown", vorschauOffen: false };

  function baueExportHtml(zustand, datumISO) {
    var woche = holeAktuelleWoche(zustand, datumISO);
    var montag = montagDerIsoWoche(datumISO);
    var zielText =
      exportAuswahl.zeitraum === "woche"
        ? "Woche " + woche.schluessel + " (Mo " + formatDateGerman(montag) + " – So " + formatDateGerman(verschiebeTag(montag, 6)) + ")"
        : formatDateGerman(datumISO) + " (" + datumISO + ")";

    var dateiname = baueExportDateiname(zustand, datumISO, exportAuswahl.zeitraum, exportAuswahl.format);
    var vorschauHtml = "";
    if (exportAuswahl.vorschauOffen) {
      var inhalt = exportInhaltFuer(zustand, datumISO, exportAuswahl.zeitraum, exportAuswahl.format);
      vorschauHtml = '<pre class="export-vorschau">' + escHtml(inhalt) + "</pre>";
    }

    return (
      '<div class="card export-card">' +
        '<h2 class="section-heading">Export</h2>' +
        '<p class="export-hint">Exportiert <strong>' + escHtml(zielText) + "</strong> als Datei <code>" + escHtml(dateiname) + "</code>.</p>" +

        '<fieldset class="export-fieldset">' +
          "<legend>Zeitraum</legend>" +
          '<label class="radio-field"><input type="radio" name="export-zeitraum" value="tag"' +
            (exportAuswahl.zeitraum === "tag" ? " checked" : "") + "> Aktueller Tag</label>" +
          '<label class="radio-field"><input type="radio" name="export-zeitraum" value="woche"' +
            (exportAuswahl.zeitraum === "woche" ? " checked" : "") + "> Aktuelle Woche (KW " + woche.schluessel.slice(6) + ")</label>" +
        "</fieldset>" +

        '<fieldset class="export-fieldset">' +
          "<legend>Format</legend>" +
          '<label class="radio-field"><input type="radio" name="export-format" value="markdown"' +
            (exportAuswahl.format === "markdown" ? " checked" : "") + "> Markdown (.md)</label>" +
          '<label class="radio-field"><input type="radio" name="export-format" value="json"' +
            (exportAuswahl.format === "json" ? " checked" : "") + "> JSON (.json)</label>" +
        "</fieldset>" +

        '<div class="export-aktionen">' +
          '<button type="button" class="btn-add" data-action="export-download">Herunterladen</button>' +
          '<button type="button" class="link-button" data-action="export-vorschau-toggle">' +
            (exportAuswahl.vorschauOffen ? "Vorschau ausblenden" : "Vorschau anzeigen") +
          "</button>" +
        "</div>" +

        vorschauHtml +
      "</div>"
    );
  }

  // ---- 11.8 Rendering + Verdrahtung ----

  function renderExportTab(zustand, datumISO) {
    var container = document.getElementById("export-content");
    if (!container) {
      return;
    }
    container.innerHTML = baueExportHtml(zustand, datumISO);
  }

  // Event-Delegation auf dem stabilen Container — analog initErnaehrung()/initTraining().
  function initExport(zustand) {
    var container = document.getElementById("export-content");
    if (!container) {
      return;
    }

    function aktuellesDatum() {
      return zustand.settings.ausgewaehltesDatum;
    }

    function neuRendern() {
      renderExportTab(zustand, aktuellesDatum());
    }

    container.addEventListener("change", function (event) {
      var zeitraumTarget = event.target.closest('[name="export-zeitraum"]');
      if (zeitraumTarget) {
        exportAuswahl.zeitraum = zeitraumTarget.value;
        neuRendern();
        return;
      }
      var formatTarget = event.target.closest('[name="export-format"]');
      if (formatTarget) {
        exportAuswahl.format = formatTarget.value;
        neuRendern();
      }
    });

    container.addEventListener("click", function (event) {
      var downloadTarget = event.target.closest('[data-action="export-download"]');
      if (downloadTarget) {
        var datumISO = aktuellesDatum();
        var inhalt = exportInhaltFuer(zustand, datumISO, exportAuswahl.zeitraum, exportAuswahl.format);
        var dateiname = baueExportDateiname(zustand, datumISO, exportAuswahl.zeitraum, exportAuswahl.format);
        var mime = exportAuswahl.format === "json" ? "application/json" : "text/markdown";
        loeseExportDownloadAus(inhalt, dateiname, mime);
        return;
      }
      var vorschauTarget = event.target.closest('[data-action="export-vorschau-toggle"]');
      if (vorschauTarget) {
        exportAuswahl.vorschauOffen = !exportAuswahl.vorschauOffen;
        neuRendern();
      }
    });

    rendereNurWennSichtbar(zustand, "export", neuRendern);
  }

  /* ------------------------------------------------------------------
   * 12. Initialisierung
   * ------------------------------------------------------------------ */

  // Theme sofort anwenden (noch vor DOMContentLoaded), um ein Aufblitzen des
  // falschen Farbschemas beim Laden zu vermeiden.
  var state = loadState();
  applyTheme(getEffectiveTheme(state));

  document.addEventListener("DOMContentLoaded", function () {
    initTheme(state);
    initTabs(state);
    // Registriert die Tab-Renderer VOR initDatePicker, damit der Startaufruf
    // von setSelectedDate() innerhalb initDatePicker bereits den ersten Render
    // des aktiven Start-Tabs auslöst (inaktive Tabs rendern beim Sichtbarwerden).
    initErnaehrung(state);
    initTraining(state);
    initExport(state);
    initDatePicker(state);
  });

  /* ------------------------------------------------------------------
   * 13. Öffentliche Schnittstelle
   * ------------------------------------------------------------------ */

  window.Formkurve = {
    // Zustand
    state: state,
    loadState: loadState,
    saveState: saveState,
    getDay: getDay,
    setDay: setDay,
    getWeek: getWeek,
    setWeek: setWeek,
    createLeererTag: createLeererTag,
    createLeereWoche: createLeereWoche,

    // Referenzdaten
    MAHLZEITEN_SLOTS: MAHLZEITEN_SLOTS,
    UEBERSCHREIBBARE_SLOTS: UEBERSCHREIBBARE_SLOTS,
    TAGESZIELE: TAGESZIELE,
    TRAININGS_EINHEITEN_TYPEN: TRAININGS_EINHEITEN_TYPEN,
    DELOAD_INTERVALL_WOCHEN: DELOAD_INTERVALL_WOCHEN,

    // Datumshilfen
    todayISO: todayISO,
    formatDateGerman: formatDateGerman,
    getWeekKey: getWeekKey,
    verschiebeTag: verschiebeTag,

    // Navigation / Ereignisse
    switchTab: switchTab,
    onTabChange: onTabChange,
    setSelectedDate: setSelectedDate,
    onDateChange: onDateChange,

    // Ernährung (Andock-Punkte für T3.4/T3.5 — Export braucht v. a.
    // holeErnaehrungsTag/berechneTagesSumme/holeAktuelleWoche)
    holeErnaehrungsTag: holeErnaehrungsTag,
    berechneTagesSumme: berechneTagesSumme,
    holeAktuelleWoche: holeAktuelleWoche,
    toggleSlot: toggleSlot,
    setSlotOverride: setSlotOverride,
    resetSlotOverride: resetSlotOverride,
    fuegeVariablenEintragHinzu: fuegeVariablenEintragHinzu,
    entferneVariablenEintrag: entferneVariablenEintrag,
    toggleFreierAbend: toggleFreierAbend,
    renderErnaehrungTab: renderErnaehrungTab,

    // Training (Andock-Punkte für T3.5 — Export braucht v. a.
    // holeTrainingsTag/berechneProgressionsVorschlag/holeDeloadStatus)
    KRAFT_UEBUNGEN: KRAFT_UEBUNGEN,
    HF_ZONEN: HF_ZONEN,
    holeTrainingsTag: holeTrainingsTag,
    findeLetzteEinheitDesTyps: findeLetzteEinheitDesTyps,
    findeLetztesGewicht: findeLetztesGewicht,
    berechneProgressionsVorschlag: berechneProgressionsVorschlag,
    holeDeloadStatus: holeDeloadStatus,
    markiereDeloadHeute: markiereDeloadHeute,
    fuegeEinheitHinzu: fuegeEinheitHinzu,
    entferneEinheit: entferneEinheit,
    setKraftSatz: setKraftSatz,
    setLaufFeld: setLaufFeld,
    setBjjFeld: setBjjFeld,
    setEinheitNotiz: setEinheitNotiz,
    renderTrainingTab: renderTrainingTab,

    // Export (T3.5) — reine Bau-Funktionen für Markdown/JSON + UI-Verdrahtung
    baueTagesMarkdown: baueTagesMarkdown,
    baueWochenMarkdown: baueWochenMarkdown,
    baueExportJson: baueExportJson,
    baueExportDateiname: baueExportDateiname,
    renderExportTab: renderExportTab,
    initExport: initExport
  };
})();
