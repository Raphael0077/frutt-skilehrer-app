/* Feedback: speichert Einträge lokal und sendet sie an das konfigurierte Ziel (z. B. Google-Formular). */
(function () {
  "use strict";
  var KEY = "bp-frutt-feedback-v1";
  var ziel = null; // Konfiguration aus data/feedback-ziel.json

  function lesen() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function schreiben(liste) {
    try { localStorage.setItem(KEY, JSON.stringify(liste)); return true; } catch (e) { return false; }
  }
  function zielBereit(z) {
    if (!z || z.aktiv !== true || !z.formularId) return false;
    var f = z.felder || {};
    return !!(f.text && /^entry\.\d+$/.test(f.text));
  }
  function formularUrl(z) {
    return "https://docs.google.com/forms/d/e/" + encodeURIComponent(z.formularId) + "/formResponse";
  }

  async function ladeZiel() {
    try {
      var r = await fetch("data/feedback-ziel.json", { cache: "no-cache" });
      if (r.ok) ziel = await r.json();
    } catch (e) { /* offline und nicht im Cache: kein Ziel */ }
    return ziel;
  }

  function neuId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function speichern(eintrag) {
    var liste = lesen();
    eintrag.id = neuId();
    eintrag.zeit = new Date().toISOString();
    eintrag.status = "wartet";
    liste.push(eintrag);
    var ok = schreiben(liste);
    return ok ? eintrag : null;
  }

  function sendeEintrag(e) {
    var f = ziel.felder;
    var body = new URLSearchParams();
    var werte = {
      level: e.level, punkt: e.punkt, punktId: e.punktId, art: e.art,
      text: e.text, name: e.name || "", appVersion: e.appVersion
    };
    Object.keys(werte).forEach(function (k) {
      if (f[k] && /^entry\.\d+$/.test(f[k])) body.append(f[k], werte[k] == null ? "" : String(werte[k]));
    });
    // no-cors: Die Antwort des Formulars ist nicht lesbar. Der Empfang kann deshalb nicht bestätigt werden.
    return fetch(formularUrl(ziel), {
      method: "POST", mode: "no-cors", body: body, keepalive: true
    });
  }

  /* Versucht, alle wartenden Einträge zu senden. Gibt eine Zusammenfassung zurück.
     Läuft nie doppelt gleichzeitig, damit kein Eintrag zweimal verschickt wird. */
  var laufend = null;
  function sendeWartende() {
    if (laufend) return laufend;
    laufend = sendeWartendeIntern().finally(function () { laufend = null; });
    return laufend;
  }
  async function sendeWartendeIntern() {
    var liste = lesen();
    var erg = { bereit: zielBereit(ziel), gesendet: 0, fehler: 0, wartend: 0 };
    if (!erg.bereit || !navigator.onLine) {
      erg.wartend = liste.filter(function (x) { return x.status === "wartet"; }).length;
      return erg;
    }
    for (var i = 0; i < liste.length; i++) {
      var e = liste[i];
      if (e.status !== "wartet") continue;
      try {
        await sendeEintrag(e);
        e.status = "gesendet";
        e.gesendetZeit = new Date().toISOString();
        erg.gesendet++;
      } catch (err) {
        erg.fehler++;
      }
    }
    schreiben(liste);
    erg.wartend = lesen().filter(function (x) { return x.status === "wartet"; }).length;
    return erg;
  }

  function loeschen(id) {
    schreiben(lesen().filter(function (x) { return x.id !== id; }));
  }
  function alleLoeschen() { schreiben([]); }

  window.Feedback = {
    ladeZiel: ladeZiel,
    zielBereit: function () { return zielBereit(ziel); },
    zielKonfig: function () { return ziel; },
    lesen: lesen,
    speichern: speichern,
    sendeWartende: sendeWartende,
    loeschen: loeschen,
    alleLoeschen: alleLoeschen
  };
})();
