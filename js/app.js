/* Snow League Melchsee-Frutt – App (Hash-Routing, Inhalte aus data/inhalt.json) */
(function () {
  "use strict";
  var D = null;           // Inhalte
  var IDX = {};           // id -> Eintrag
  var APP = document.getElementById("inhalt");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hatInhalt(p) {
    return !!(p.kurz || p.ziel || (p.uebungen && p.uebungen.length) || (p.wissen && p.wissen.length) || (p.erklaerung && p.erklaerung.length));
  }
  function uebungsListe(arr) {
    if (!arr || !arr.length) return "";
    return '<ul class="uebungs-liste">' + arr.map(function (u) {
      if (typeof u === "string") return "<li>" + esc(u) + "</li>";
      var h = "<li><strong class=\"uebung-name\">" + esc(u.name) + "</strong>" + (u.text ? '<span class="uebung-text">' + esc(u.text) + "</span>" : "");
        if (u.punkte && u.punkte.length) h += '<ul class="uebung-punkte">' + u.punkte.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
        h += medienKnoepfe(u.medien);
        return h + "</li>";
    }).join("") + "</ul>";
  }

  /* Links zu Geschichte (PDF), Video (eigene Dateien unter ./media/) oder offiziellen Webseiten (https://) */
  function medienKnoepfe(arr) {
    var m = (arr || []).filter(function (x) {
      if (typeof x.url !== "string") return false;
      if (/^https:\/\/[A-Za-z0-9.-]+\//.test(x.url)) return true;
      return /^\.\/media\/[A-Za-z0-9._\/-]+$/.test(x.url) && x.url.indexOf("..") === -1;
    });
    if (!m.length) return "";
    return '<div class="uebung-medien">' + m.map(function (x) {
      var video = x.art === "video";
      var extern = x.art === "link";
      var symbol = video ? "▶" : (extern ? "↗" : "\uD83D\uDCD6");
      return '<a class="medien-knopf' + (video ? " medien-video" : (extern ? " medien-extern" : " medien-pdf")) + '" href="' + esc(x.url) + '" target="_blank" rel="noopener"><span class="medien-symbol" aria-hidden="true">' + symbol + "</span><span>" + esc(x.name) + "</span></a>";
    }).join("") + "</div>";
  }

  function liste(arr, tag) {
    if (!arr || !arr.length) return "";
    tag = tag || "ul";
    return "<" + tag + ">" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</" + tag + ">";
  }

  /* ---------- Index aufbauen ---------- */
  function indexAufbauen() {
    D.leagues.forEach(function (lg) {
      var wissenLg = lg.wissenVon ? D.leagues.filter(function (x) { return x.id === lg.wissenVon; })[0] : lg;
      lg._wissen = wissenLg;
      lg.levels.forEach(function (lv) {
        lv.league = lg;
        lv.punkte.forEach(function (p, i) {
          p.nr = i + 1; p.level = lv; p.league = lg; p.gruppe = lv.punkte;
          p.pfad = lv.art === "disziplin" ? lv.name : "Ich kann";
          p.ort = lg.name + (lv.name !== lg.name ? " · " + lv.name : "");
          p.zurueck = "#/level/" + lv.id;
          IDX[p.id] = p;
        });
      });
      [["weiss", "Ich weiss"], ["entdecke", "Ich entdecke"]].forEach(function (pair) {
        (lg[pair[0]] || []).forEach(function (p, i) {
          p.nr = i + 1; p.league = lg; p.gruppe = lg[pair[0]]; p.pfad = pair[1];
          p.ort = lg.name + " · " + pair[1];
          p.zurueck = "#/pfad/" + lg.id + "/" + pair[0];
          IDX[p.id] = p;
        });
      });
      (lg.parcours || []).forEach(function (pc) {
        pc.league = lg; pc.levelObj = lg.levels.filter(function (l) { return l.id === pc.level; })[0];
      });
    });
  }

  function krumen(teile) {
    var h = '<nav class="krumen" aria-label="Pfad">';
    teile.forEach(function (t, i) {
      if (i) h += '<span class="trenner" aria-hidden="true">›</span>';
      h += t.href ? '<a href="' + t.href + '">' + esc(t.name) + "</a>" : "<span>" + esc(t.name) + "</span>";
    });
    return h + "</nav>";
  }

  /* ---------- Start ---------- */
  function startSeite() {
    var h = '<div class="start-kopf"><h1>League-Übersicht</h1><p class="lead">Tippe auf ein Level («Ich kann») oder auf «Ich weiss» bzw. «Ich entdecke».</p></div><div class="uebersicht">';
    D.leagues.forEach(function (lg) {
      var w = lg._wissen;
      var hatWissen = (w.weiss && w.weiss.length) || (w.entdecke && w.entdecke.length);
      h += '<section class="league-block ' + lg.farbe + '" aria-label="' + esc(lg.name) + '">';
      h += '<div class="league-titel"><span>' + esc(lg.name) + (lg.untertitel ? '<br><small style="font-weight:600">' + esc(lg.untertitel) + "</small>" : "") + "</span></div>";
      h += '<div class="league-raster' + (hatWissen ? "" : " ohne-wissen") + '"><div class="level-spalte">';
      lg.levels.forEach(function (lv) {
        var label = lv.kurz ? lv.kurz : lv.name;
        h += '<a class="kachel level-kachel" href="#/level/' + lv.id + '"><span class="kachel-text"><span>' + esc(label) + '</span><small class="kann-marke">Ich kann</small></span><span class="pfeil" aria-hidden="true">›</span></a>';
      });
      h += "</div>";
      if (hatWissen) {
        h += '<div class="wissen-spalte">';
        [["weiss", "Ich weiss"], ["entdecke", "Ich entdecke"]].forEach(function (pair) {
          if (w[pair[0]] && w[pair[0]].length) h += '<a class="kachel wissen" href="#/pfad/' + w.id + '/' + pair[0] + '"><span>' + pair[1] + '</span><small>' + w[pair[0]].length + (pair[0] === "weiss" ? " Themen" : " Skills") + (w !== lg ? "<br>" + esc(w.name) : "") + "</small></a>";
        });
        h += "</div>";
      }
      h += "</div></section>";
    });
    h += "</div>";
    h += '<div class="start-extra"><a class="extra-knopf" href="#/suche">Suche</a><a class="extra-knopf notfall" href="#/notfall">Notfall-Nummern</a></div>';
    return h;
  }

  /* ---------- Offizielle Seite / Videos ---------- */
  function offiziellLink(url, text) {
    if (!url || !/^https:\/\//.test(url)) return "";
    return '<p class="offiziell-link"><a href="' + esc(url) + '" target="_blank" rel="noopener"><span aria-hidden="true">↗ </span>' + esc(text) + ' <small>(Swiss Snowsports, öffnet neuen Tab)</small></a></p>';
  }
  function videoBox(p) {
    var vids = (p.videos || []).filter(function (v) { return /^https:\/\//.test(v.url); });
    if (!vids.length) return "";
    var h = '<div class="video-box">';
    vids.forEach(function (v) {
      h += '<a class="video-link" href="' + esc(v.url) + '" target="_blank" rel="noopener"><span class="video-symbol" aria-hidden="true">▶</span><span class="video-text"><strong>Lernvideo ansehen</strong><small>' + esc(v.titel || p.name) + " · Quelle: " + esc(v.quelle || "Swiss Snowsports") + "</small></span></a>";
    });
    h += '<p class="video-offline"' + (navigator.onLine ? " hidden" : "") + ">Hinweis: Für Lernvideos brauchst du eine Internetverbindung.</p>";
    return h + "</div>";
  }

  /* ---------- League: Entdecken und Wissen ---------- */
  function leagueSeite(id) {
    var lg = D.leagues.filter(function (x) { return x.id === id; })[0];
    if (!lg) return nichtGefunden();
    var h = krumen([{ name: "Übersicht", href: "#/" }, { name: lg.name }]);
    h += '<div class="level-banner ' + lg.farbe + '"><p class="league-name">Entdecken und Wissen</p><h1>' + esc(lg.name) + "</h1></div>";
    [["weiss", "Ich weiss", "Wissen rund um Piste, Sicherheit und Bergwelt"], ["entdecke", "Ich entdecke", "Zusätzliche Skills zum spielerischen Erweitern"]].forEach(function (t) {
      var arr = lg[t[0]] || [];
      if (!arr.length) return;
      h += '<div class="pfad-titel"><h2>' + t[1] + "</h2><small>" + arr.length + " Punkte</small></div>";
      h += punktListe(arr, lg.farbe);
    });
    h += '<div class="pfad-titel"><h2>Levels</h2></div><ul class="punkt-liste">';
    lg.levels.forEach(function (lv) {
      h += '<li><a class="parcours-link" href="#/level/' + lv.id + '"><span>' + esc(lv.name) + ' · Ich kann</span><span aria-hidden="true">›</span></a></li>';
    });
    if (lg.id === "academy") h += '<li><a class="parcours-link" href="#/level/rookie"><span>Academy Rookie · Ich kann</span><span aria-hidden="true">›</span></a></li>';
    h += "</ul>";
    h += offiziellLink(lg.offiziell, "Offizielle Seite «Entdecken & Wissen» ansehen");
    return h;
  }

  /* ---------- Stufen-Eignung für «Ich entdecke» (✓ Ja, ○ Möglich, ✕ Nein) ---------- */
  var EIGNUNG_STUFEN = {
    blue: [{ key: "prince", label: "Prince/Princess", kurz: "Prince" }, { key: "king", label: "King/Queen", kurz: "King" }, { key: "star", label: "Star", kurz: "Star" }],
    red: [{ key: "prince", label: "Prince/Princess", kurz: "Prince" }, { key: "king", label: "King/Queen", kurz: "King" }, { key: "star", label: "Star", kurz: "Star" }],
    academy: [{ key: "freestyle", label: "Freestyle", kurz: "Freestyle" }, { key: "freeride", label: "Freeride", kurz: "Freeride" }, { key: "race", label: "Race", kurz: "Race" }]
  };
  var EIGNUNG_TEXT = { ja: "Ja", moeglich: "Möglich", nein: "Nein" };
  var EIGNUNG_ZEICHEN = { ja: "✓", moeglich: "○", nein: "✕" };
  var eignungFilter = {};   // league-id -> gewählte Stufe (bleibt beim Zurücknavigieren erhalten)

  function eignungStufen(lg, arr) {
    var st = EIGNUNG_STUFEN[lg.id];
    if (!st || !arr || !arr.some(function (p) { return p.stufenEignung; })) return null;
    return st;
  }
  function eignungWert(p, key) {
    var w = p.stufenEignung && p.stufenEignung[key];
    return EIGNUNG_TEXT[w] ? w : null;
  }
  function eignungLegende(klasse) {
    return '<p class="eignung-legende' + (klasse ? " " + klasse : "") + '" aria-label="Legende">' +
      ["ja", "moeglich", "nein"].map(function (w) {
        return '<span class="eignung-legende-teil"><span class="eignung-zeichen e-' + w + '" aria-hidden="true">' + EIGNUNG_ZEICHEN[w] + "</span> " + EIGNUNG_TEXT[w] + "</span>";
      }).join('<span class="eignung-trenner" aria-hidden="true"> · </span>') + "</p>";
  }
  function eignungBadges(p, stufen, aktiv, lang) {
    if (!p.stufenEignung) return "";
    return '<span class="eignung-badges">' + stufen.map(function (st) {
      var w = eignungWert(p, st.key);
      if (!w) return "";
      var name = lang ? st.label : st.kurz;
      return '<span class="eignung-badge e-' + w + (aktiv === st.key ? " aktiv" : "") + '" title="' + esc(st.label + ": " + EIGNUNG_TEXT[w]) + '">' +
        '<span class="eignung-stufe">' + esc(name) + '</span><span class="eignung-zeichen" aria-hidden="true">' + EIGNUNG_ZEICHEN[w] + '</span>' +
        '<span class="nur-lesen">' + esc(st.label + ": " + EIGNUNG_TEXT[w]) + "</span></span>";
    }).join("") + "</span>";
  }
  function eignungFilterLeiste(lg, stufen, aktiv) {
    var knoepfe = [{ key: "alle", label: "Alle" }].concat(stufen);
    return '<div class="eignung-filter" role="group" aria-label="Nach Stufe filtern" data-league="' + esc(lg.id) + '">' +
      '<span class="eignung-filter-titel">Stufe:</span>' +
      knoepfe.map(function (k) {
        var an = (aktiv || "alle") === k.key;
        return '<button type="button" class="eignung-filter-knopf' + (an ? " aktiv" : "") + '" data-stufe="' + esc(k.key) + '" aria-pressed="' + (an ? "true" : "false") + '">' + esc(k.label) + "</button>";
      }).join("") + "</div>";
  }
  function eignungListe(lg, arr, farbe, stufen, aktiv) {
    var sichtbar = arr, versteckt = 0;
    if (aktiv && aktiv !== "alle") {
      var ja = [], moeglich = [], rest = [];
      arr.forEach(function (p) {
        var w = eignungWert(p, aktiv);
        if (w === "nein") versteckt++;
        else if (w === "ja") ja.push(p);
        else if (w === "moeglich") moeglich.push(p);
        else rest.push(p);
      });
      sichtbar = ja.concat(moeglich, rest);
    }
    var h = '<ul class="punkt-liste">';
    sichtbar.forEach(function (p) {
      h += '<li><a class="punkt-karte ' + farbe + (p.stufenEignung ? " mit-eignung" : "") + '" href="#/punkt/' + p.id + '">' +
        '<span class="nr" aria-hidden="true">' + p.nr + "</span>" +
        '<span class="name">' + esc(p.name) + eignungBadges(p, stufen, aktiv && aktiv !== "alle" ? aktiv : null, false) + "</span>" +
        (hatInhalt(p) ? "" : '<span class="mini-folgt">folgt</span>') +
        '<span class="pfeil" aria-hidden="true">›</span></a></li>';
    });
    h += "</ul>";
    if (versteckt) h += '<p class="eignung-hinweis">' + versteckt + (versteckt === 1 ? " Thema" : " Themen") + ' für diese Stufe ausgeblendet (✕)</p>';
    return h;
  }
  function eignungDetail(p) {
    var stufen = EIGNUNG_STUFEN[p.league.id];
    if (!stufen || !p.stufenEignung || p.level) return "";
    return '<div class="eignung-detail"><p class="eignung-detail-titel">Eignung nach Stufe</p>' +
      eignungBadges(p, stufen, null, true) + eignungLegende("klein") + "</div>";
  }

  function punktListe(arr, farbe) {
    var h = '<ul class="punkt-liste">';
    arr.forEach(function (p) {
      h += '<li><a class="punkt-karte ' + farbe + '" href="#/punkt/' + p.id + '">' +
        '<span class="nr" aria-hidden="true">' + p.nr + "</span>" +
        '<span class="name">' + esc(p.name) + "</span>" +
        (hatInhalt(p) ? "" : '<span class="mini-folgt">folgt</span>') +
        '<span class="pfeil" aria-hidden="true">›</span></a></li>';
    });
    return h + "</ul>";
  }

  /* ---------- Level ---------- */
  function levelSeite(id) {
    var lv = null, lg = null;
    D.leagues.forEach(function (l) { l.levels.forEach(function (x) { if (x.id === id) { lv = x; lg = l; } }); });
    if (!lv) return nichtGefunden();
    var w = lg._wissen;
    var h = krumen([{ name: "Übersicht", href: "#/" }, { name: lg.name }]);
    h += '<div class="level-banner ' + lg.farbe + '"><p class="league-name">' + esc(lg.name) + '</p><h1>' + esc(lv.name) + "</h1></div>";
    h += '<div class="pfad-titel"><h2>Ich kann</h2><small>' + lv.punkte.length + " Punkte</small></div>";
    h += punktListe(lv.punkte, lg.farbe);
    if ((w.weiss && w.weiss.length) || (w.entdecke && w.entdecke.length)) {
      h += '<div class="pfad-titel"><h2>Dazu in der ' + esc(w.name) + "</h2></div>";
      h += '<div class="pfad-knoepfe">';
      if (w.weiss && w.weiss.length) h += '<a class="pfad-knopf ' + lg.farbe + '" href="#/pfad/' + w.id + '/weiss"><strong>Ich weiss</strong><small>' + w.weiss.length + " Themen</small></a>";
      if (w.entdecke && w.entdecke.length) h += '<a class="pfad-knopf ' + lg.farbe + '" href="#/pfad/' + w.id + '/entdecke"><strong>Ich entdecke</strong><small>' + w.entdecke.length + " Skills</small></a>";
      h += "</div>";
    }
    var pc = (lg.parcours || []).filter(function (x) { return x.level === lv.id; })[0];
    if (pc) h += '<a class="parcours-link" href="#/parcours/' + pc.id + '"><span>' + esc(pc.name) + ": " + esc(pc.titel) + '</span><span aria-hidden="true">›</span></a>';
    if (lg.info) h += '<p class="info-box">' + esc(lg.info) + "</p>";
    if (lv.offiziell && lv.punkte.some(function (x) { return !(x.videos && x.videos.length); })) h += offiziellLink(lv.offiziell, "Offizielle Seite zu diesem Level ansehen");
    return h;
  }

  function pfadSeite(lid, pfad) {
    var lg = D.leagues.filter(function (x) { return x.id === lid; })[0];
    if (!lg || (pfad !== "weiss" && pfad !== "entdecke") || !lg[pfad]) return nichtGefunden();
    var name = pfad === "weiss" ? "Ich weiss" : "Ich entdecke";
    var h = krumen([{ name: "Übersicht", href: "#/" }, { name: lg.name }, { name: name }]);
    h += '<div class="level-banner ' + lg.farbe + '"><p class="league-name">' + esc(lg.name) + "</p><h1>" + name + "</h1></div>";
    var stufen = pfad === "entdecke" ? eignungStufen(lg, lg[pfad]) : null;
    if (stufen) {
      var aktiv = "alle";   // Übersicht startet immer mit «Alle»
      if (aktiv !== "alle" && !stufen.some(function (x) { return x.key === aktiv; })) aktiv = "alle";
      h += '<div class="eignung-kopf">' + eignungLegende() + eignungFilterLeiste(lg, stufen, aktiv) + "</div>";
      h += '<div id="eignung-liste">' + eignungListe(lg, lg[pfad], lg.farbe, stufen, aktiv) + "</div>";
    } else {
      h += punktListe(lg[pfad], lg.farbe);
    }
    var anderer = pfad === "weiss" ? "entdecke" : "weiss";
    if (lg[anderer] && lg[anderer].length) h += '<a class="parcours-link" href="#/pfad/' + lg.id + "/" + anderer + '"><span>' + (anderer === "weiss" ? "Ich weiss" : "Ich entdecke") + '</span><span aria-hidden="true">›</span></a>';
    h += offiziellLink(lg.offiziell, "Offizielle Seite «Entdecken & Wissen» ansehen");
    return h;
  }

  /* ---------- Punkt ---------- */
  function abschnitt(titel, inhalt, offen) {
    if (!inhalt) return "";
    if (offen) return '<section class="abschnitt"><h2>' + esc(titel) + "</h2>" + inhalt + "</section>";
    return '<details class="abschnitt"><summary>' + esc(titel) + '</summary><div class="detail-inhalt">' + inhalt + "</div></details>";
  }

  function punktSeite(id) {
    var p = IDX[id];
    if (!p) return nichtGefunden();
    var lg = p.league, farbe = lg.farbe;
    var teile = [{ name: "Übersicht", href: "#/" }];
    if (p.level) {
      teile.push({ name: p.level.name, href: "#/level/" + p.level.id });
      teile.push({ name: "Ich kann" });
    } else {
      teile.push({ name: lg.name });
      teile.push({ name: p.pfad, href: "#/pfad/" + lg.id + "/" + (p.pfad === "Ich weiss" ? "weiss" : "entdecke") });
    }
    var h = krumen(teile);
    h += '<div class="punkt-kopf ' + farbe + '"><p class="pfad-name">' + esc(p.ort) + " · " + esc(p.pfad) + " · " + p.nr + " von " + p.gruppe.length + "</p><h1>" + esc(p.name) + "</h1></div>";
    h += videoBox(p);
    h += eignungDetail(p);

    if (!hatInhalt(p)) {
      h += '<div class="folgt-box"><p><strong>Die Inhalte zu diesem Punkt folgen noch.</strong> Deine Ideen und Wünsche für diesen Punkt kannst du unten gleich eintragen.</p></div>';
    } else {
      if (p.kurz) h += '<div class="wichtig"><strong>Das Wichtigste</strong><p>' + esc(p.kurz) + "</p></div>";
      if (p.hinweis) h += '<p class="info-box">' + esc(p.hinweis) + "</p>";
      h += abschnitt("Übungen und Spielformen", uebungsListe(p.uebungen), true);
      if (p.gemerkt && p.gemerkt.length) {
        h += abschnitt("Kurz gemerkt", '<ul class="gemerkt">' + p.gemerkt.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>", true);
      }
      if (p.fragen && p.fragen.length) {
        var q = '<dl class="fragen">' + p.fragen.map(function (x) { return "<dt>" + esc(x.q) + "</dt><dd>" + esc(x.a) + "</dd>"; }).join("") + "</dl>";
        h += abschnitt(p.gemerkt ? "Quiz für die Gruppe" : "Fragen für die Gruppe", q, !!p.gemerkt);
      }
      if (p.erklaerung && p.erklaerung.length) {
        var istEntdecke = p.erklaerung.length === 1 && /^So erkläre/.test(p.erklaerung[0]);
        var e = p.erklaerung.map(function (x) {
          var m = !istEntdecke && x.length < 70 && !/[.!?:»)]$/.test(x);
          return m ? '<p class="erklaer-titel">' + esc(x) + "</p>" : "<p>" + esc(x) + "</p>";
        }).join("");
        h += abschnitt(istEntdecke ? "So erkläre ich es" : (p.gemerkt ? "Erklärung zum Vorlesen und Erzählen" : "Erklärung"), '<div class="erklaerung">' + e + "</div>", false);
      }
      if (p.links && p.links.length) {
        h += '<p class="mehr-links">' + p.links.filter(function (l) { return /^https:\/\//.test(l.url); }).map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.name) + "</a>"; }).join("<br>") + "</p>";
      }
      h += abschnitt("Wissen zum Thema", liste(p.wissen), true);
      var z = "";
      if (p.ziel) z += "<p>" + esc(p.ziel) + "</p>";
      if (p.situation) z += '<p class="situation">Gelände / Situation: ' + esc(p.situation) + "</p>";
      h += abschnitt("Ziel und Gelände", z, false);
      if (p.fehler && p.fehler.length) {
        var t = '<ul class="fehler-liste">' + p.fehler.map(function (f) { return "<li><strong>" + esc(f.f) + "</strong><span>→ " + esc(f.k) + "</span></li>"; }).join("") + "</ul>";
        h += abschnitt("Typische Fehler und Korrektur", t, false);
      }
      h += abschnitt("Technik- und Methodik-Tipps", liste(p.bilder), false);
      if (p.stufen && p.stufen.length) {
        var st = '<ul class="stufen-liste">' + p.stufen.map(function (x) { return "<li><strong>" + esc(x.stufe) + "</strong><span>" + esc(x.text) + "</span></li>"; }).join("") + "</ul>";
        if (p.stufentipp) st += '<p class="stufen-tipp">' + esc(p.stufentipp) + "</p>";
        h += abschnitt("Aufbau in Stufen", st, false);
      }
      var g = "";
      if (p.gelaende) g += "<p><strong>Gelände:</strong> " + esc(p.gelaende) + "</p>";
      if (p.frutt) g += "<p>" + esc(p.frutt) + "</p>";
      h += abschnitt("Frutt-Tipp", g, false);
      h += abschnitt("Sicherheit und Organisation", (p.sicherheit ? "<p>" + esc(p.sicherheit) + "</p>" : "") + medienKnoepfe(p.sicherheitLinks), false);
      h += abschnitt("Passt dazu", p.weiter ? "<p>" + esc(p.weiter) + "</p>" : "", false);
    }

    // Vor / Zurück innerhalb der Gruppe
    var i = p.gruppe.indexOf(p);
    var vor = p.gruppe[i - 1], nach = p.gruppe[i + 1];
    h += '<nav class="blaettern" aria-label="Vorheriger und nächster Punkt">';
    h += vor ? '<a href="#/punkt/' + vor.id + '"><small>‹ Zurück</small><b>' + esc(vor.name) + "</b></a>" : '<a href="' + p.zurueck + '"><small>‹ Zurück</small><b>Zur Übersicht</b></a>';
    h += nach ? '<a class="weiter" href="#/punkt/' + nach.id + '"><small>Weiter ›</small><b>' + esc(nach.name) + "</b></a>" : '<a class="weiter" href="' + p.zurueck + '"><small>Weiter ›</small><b>Zur Übersicht</b></a>';
    h += "</nav>";

    h += feedbackFormular(p);
    return h;
  }

  /* ---------- Parcours ---------- */
  function parcoursSeite(id) {
    var pc = null;
    D.leagues.forEach(function (lg) { (lg.parcours || []).forEach(function (x) { if (x.id === id) pc = x; }); });
    if (!pc) return nichtGefunden();
    var lg = pc.league;
    var h = krumen([{ name: "Übersicht", href: "#/" }, { name: pc.levelObj.name, href: "#/level/" + pc.level }, { name: "Parcours" }]);
    h += '<div class="punkt-kopf ' + lg.farbe + '"><p class="pfad-name">' + esc(lg.name) + " · " + esc(pc.levelObj.name) + '</p><h1>' + esc(pc.name) + "</h1><p>" + esc(pc.titel) + "</p></div>";
    h += '<section class="abschnitt"><h2>Gelände</h2><p>' + esc(pc.gelaende) + "</p></section>";
    h += abschnitt("Stationen", liste(pc.stationen, "ol"), true);
    h += abschnitt("Aufbau und Varianten", liste(pc.ideen), true);
    h += abschnitt("Worauf achten? (Beobachten)", liste(pc.beobachten), false);
    h += abschnitt("Sicherheit und Organisation", pc.sicherheit ? "<p>" + esc(pc.sicherheit) + "</p>" : "", false);
    h += abschnitt("Frutt-Tipp", pc.frutt ? "<p>" + esc(pc.frutt) + "</p>" : "", false);
    h += '<nav class="blaettern"><a href="#/level/' + pc.level + '"><small>‹ Zurück</small><b>' + esc(pc.levelObj.name) + '</b></a><span class="leer"></span></nav>';
    h += feedbackFormular({ id: pc.id, name: pc.name + ": " + pc.titel, ort: lg.name + " · " + pc.levelObj.name });
    return h;
  }

  /* ---------- Feedback ---------- */
  function feedbackFormular(p) {
    var bereit = window.Feedback.zielBereit();
    var h = '<section class="feedback" aria-labelledby="fb-titel"><h2 id="fb-titel">Feedback oder Idee</h2>';
    h += '<p class="lead" style="margin-bottom:8px">Was fehlt, was funktioniert, welche Übung hast du ergänzt? Schreib es hier zu diesem Punkt.</p>';
    h += '<form id="fb-form" data-punkt-id="' + esc(p.id) + '" data-punkt="' + esc(p.name) + '" data-level="' + esc(p.ort) + '" novalidate>';
    h += '<fieldset class="art-wahl"><legend>Art</legend>' +
      '<label><input type="radio" name="art" value="Feedback" checked> Feedback</label>' +
      '<label><input type="radio" name="art" value="Idee"> Idee</label></fieldset>';
    h += '<label for="fb-text">Dein Text</label><textarea id="fb-text" name="text" required maxlength="3000" placeholder="Zum Beispiel: Übung, Frutt-Tipp, Fehler im Text …"></textarea>';
    h += '<label for="fb-name">Name <small>(freiwillig)</small></label><input type="text" id="fb-name" name="name" maxlength="80" autocomplete="name">';
    h += '<button type="submit" class="senden">Senden</button>';
    h += '<p id="fb-status" class="fb-status" role="status" hidden></p>';
    if (!bereit) h += '<p class="fb-ziel-hinweis">Hinweis: Das Senden ist noch nicht eingerichtet. Dein Eintrag wird auf diesem Gerät gespeichert.</p>';
    h += '<p class="fb-ziel-hinweis"><a href="#/feedback">Meine Einträge auf diesem Gerät ansehen</a></p>';
    h += "</form></section>";
    return h;
  }

  function statusZeigen(art, text) {
    var s = document.getElementById("fb-status");
    if (!s) return;
    s.hidden = false;
    s.className = "fb-status " + art;
    s.textContent = text;
  }

  async function feedbackAbsenden(form) {
    var text = form.querySelector("#fb-text").value.trim();
    if (!text) { statusZeigen("fehler", "Bitte schreib zuerst einen Text."); form.querySelector("#fb-text").focus(); return; }
    var art = (form.querySelector('input[name="art"]:checked') || {}).value || "Feedback";
    var e = window.Feedback.speichern({
      level: form.dataset.level, punkt: form.dataset.punkt, punktId: form.dataset.punktId,
      art: art, text: text, name: form.querySelector("#fb-name").value.trim(),
      appVersion: D.meta.appVersion
    });
    if (!e) { statusZeigen("fehler", "Der Eintrag konnte auf diesem Gerät nicht gespeichert werden."); return; }
    form.querySelector("#fb-text").value = "";
    if (!window.Feedback.zielBereit()) {
      statusZeigen("info", "Gespeichert auf diesem Gerät. Das Senden ist noch nicht aktiv – der Eintrag wurde nicht verschickt.");
      return;
    }
    if (!navigator.onLine) {
      statusZeigen("info", "Kein Netz: Der Eintrag ist auf diesem Gerät gespeichert und wird gesendet, sobald wieder eine Verbindung besteht.");
      return;
    }
    var r = await window.Feedback.sendeWartende();
    if (r.fehler) statusZeigen("info", "Senden hat nicht geklappt. Der Eintrag ist gespeichert und wird später erneut gesendet.");
    else statusZeigen("ok", "Danke! Dein Eintrag wurde abgeschickt. Ob er angekommen ist, kann die App technisch nicht bestätigen; eine Kopie bleibt auf diesem Gerät.");
  }

  function feedbackListeSeite() {
    var liste = window.Feedback.lesen().slice().reverse();
    var bereit = window.Feedback.zielBereit();
    var h = krumen([{ name: "Übersicht", href: "#/" }, { name: "Meine Feedback-Einträge" }]);
    h += "<h1>Meine Feedback-Einträge</h1>";
    h += '<p class="lead">Hier siehst du die Einträge, die auf diesem Gerät gespeichert sind.</p>';
    if (!bereit) h += '<p class="fb-status info">Das Senden ist noch nicht aktiv. Die Einträge bleiben auf diesem Gerät.</p>';
    if (!liste.length) h += "<p>Noch keine Einträge.</p>";
    h += '<div class="knopf-reihe">';
    if (bereit) h += '<button type="button" id="fb-jetzt">Wartende jetzt senden</button>';
    if (liste.length) h += '<button type="button" id="fb-kopieren">Alle als Text kopieren</button>';
    h += "</div><p id=\"fb-liste-status\" class=\"fb-status\" role=\"status\" hidden></p>";
    h += '<ul class="fb-liste">';
    liste.forEach(function (e) {
      var d = new Date(e.zeit);
      h += "<li><div class=\"fb-meta\">" + esc(d.toLocaleString("de-CH")) + " · " + esc(e.art) + " · " + esc(e.level) + " · " + esc(e.punkt) +
        ' · <span class="status-marke ' + (e.status === "gesendet" ? "gesendet" : "wartet") + '">' + (e.status === "gesendet" ? "abgeschickt" : "wartet") + "</span></div>" +
        "<p>" + esc(e.text) + "</p>" + (e.name ? '<div class="fb-meta">Name: ' + esc(e.name) + "</div>" : "") + "</li>";
    });
    h += "</ul>";
    return h;
  }

  function alsText(liste) {
    return liste.map(function (e) {
      return [new Date(e.zeit).toLocaleString("de-CH"), e.art, e.level, e.punkt + " (" + e.punktId + ")", e.name || "-", e.text].join(" | ");
    }).join("\n");
  }

  /* ---------- Suche ---------- */
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function suchText(p) {
    var teile = [p.name, p.ort, p.pfad, p.kurz, p.ziel, p.frutt, p.gelaende, p.sicherheit, p.situation, p.weiter, p.hinweis];
    ["bilder", "wissen", "erklaerung", "gemerkt", "stufentipp"].forEach(function (k) { if (p[k]) teile = teile.concat(p[k]); });
    (p.uebungen || []).forEach(function (u) { if (typeof u === "string") teile.push(u); else { teile.push(u.name, u.text); if (u.punkte) teile = teile.concat(u.punkte); } });
    (p.stufen || []).forEach(function (x) { teile.push(x.stufe, x.text); });
    (p.fragen || []).forEach(function (x) { teile.push(x.q, x.a); });
    (p.fehler || []).forEach(function (f) { teile.push(f.f, f.k); });
    return teile.filter(Boolean).join(" · ");
  }
  function sucheSeite(q) {
    var h = krumen([{ name: "Übersicht", href: "#/" }, { name: "Suche" }]);
    h += '<h1>Suche</h1><div class="suche-feld"><label for="suche-eingabe" class="situation">Skill, Übung, Ort oder Stichwort</label>' +
      '<input type="search" id="suche-eingabe" value="' + esc(q || "") + '" placeholder="z. B. Pflug, Vogelbüel, Sprung" autocomplete="off" enterkeyhint="search"></div>';
    h += '<div id="suche-ergebnis">' + suchErgebnis(q || "") + "</div>";
    return h;
  }
  function suchErgebnis(q) {
    var begriffe = norm(q).split(/\s+/).filter(Boolean);
    if (!begriffe.length) return '<p class="lead">Tippe ein Stichwort ein.</p>';
    var treffer = [];
    Object.keys(IDX).forEach(function (id) {
      var p = IDX[id];
      var t = norm(suchText(p));
      if (begriffe.every(function (b) { return t.indexOf(b) >= 0; })) {
        var imNamen = begriffe.every(function (b) { return norm(p.name).indexOf(b) >= 0; });
        treffer.push({ p: p, rang: imNamen ? 0 : 1, t: suchText(p) });
      }
    });
    treffer.sort(function (a, b) { return a.rang - b.rang; });
    if (!treffer.length) return "<p>Keine Treffer für «" + esc(q) + "».</p>";
    var h = "<p class=\"situation\">" + treffer.length + (treffer.length === 1 ? " Treffer" : " Treffer") + '</p><ul class="treffer">';
    treffer.forEach(function (x) {
      var p = x.p;
      var auszug = p.kurz || "";
      h += '<li><a href="#/punkt/' + p.id + '"><span class="wo">' + esc(p.ort) + " · " + esc(p.pfad) + (hatInhalt(p) ? "" : " · Inhalte folgen") + '</span><span class="was">' + esc(p.name) + "</span>" +
        (auszug ? '<span class="auszug">' + esc(auszug) + "</span>" : "") + "</a></li>";
    });
    return h + "</ul>";
  }

  /* ---------- Notfall ---------- */
  function notfallSeite() {
    var h = krumen([{ name: "Übersicht", href: "#/" }, { name: "Notfall" }]);
    h += '<h1>Notfall</h1><p class="lead">Tippe auf eine Nummer, um anzurufen.</p><ul class="notfall-liste">';
    D.notfall.forEach(function (n) {
      h += '<li' + (n.hervor ? ' class="n-wichtig"' : "") + '><a href="tel:' + esc(n.tel) + '"><span class="n-name">' + esc(n.name) +
        (n.hinweis ? '<small class="n-hinweis">' + esc(n.hinweis) + "</small>" : "") + '</span><span class="n-nr">' + esc(n.nummer) + "</span></a></li>";
    });
    h += "</ul>";
    h += '<p class="info-box">Unfallstelle sichern, Erste Hilfe leisten und den Standort möglichst genau angeben (Piste, Lift, nächster Punkt).</p>';
    return h;
  }

  function nichtGefunden() {
    return '<h1>Seite nicht gefunden</h1><p><a href="#/">Zur Übersicht</a></p>';
  }

  /* ---------- Router ---------- */
  var letzteRoute = null;
  function route() {
    var hash = location.hash.replace(/^#/, "") || "/";
    var teile = hash.split("?")[0].split("/").filter(Boolean).map(decodeURIComponent);
    var query = hash.indexOf("?") >= 0 ? new URLSearchParams(hash.split("?")[1]) : new URLSearchParams();
    var html, titel = D.meta.titel;
    if (teile[0] === "bereich") { location.replace("#/"); return; }
    if (!teile.length) { html = startSeite(); }
    else if (teile[0] === "league") {
      var zl = D.leagues.filter(function (x) { return x.id === teile[1]; })[0];
      if (zl && zl.wissenVon) zl = lgId(zl.wissenVon);
      location.replace(zl ? "#/pfad/" + zl.id + "/" + (zl.weiss && zl.weiss.length ? "weiss" : "entdecke") : "#/");
      return;
    }
    else if (teile[0] === "level") { html = levelSeite(teile[1]); }
    else if (teile[0] === "pfad") { html = pfadSeite(teile[1], teile[2]); }
    else if (teile[0] === "punkt") { html = punktSeite(teile[1]); }
    else if (teile[0] === "parcours") { html = parcoursSeite(teile[1]); }
    else if (teile[0] === "suche") { html = sucheSeite(query.get("q") || ""); }
    else if (teile[0] === "notfall") { html = notfallSeite(); }
    else if (teile[0] === "feedback") { html = feedbackListeSeite(); }
    else { html = nichtGefunden(); }

    APP.innerHTML = html;
    var zurueck = document.getElementById("zurueck");
    zurueck.hidden = !teile.length;
    zurueck.href = zurueckZiel(teile);
    leisteAktualisieren(teile);

    var h1 = APP.querySelector("h1");
    document.title = (h1 ? h1.textContent + " · " : "") + titel + " · Testversion";
    if (letzteRoute !== null) { window.scrollTo(0, 0); APP.focus({ preventScroll: true }); }
    letzteRoute = hash;

    var ef = APP.querySelector(".eignung-filter");
    if (ef) ef.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button[data-stufe]") : null;
      if (!b) return;
      var lid = ef.getAttribute("data-league");
      eignungFilter[lid] = b.getAttribute("data-stufe");
      var lg2 = D.leagues.filter(function (x) { return x.id === lid; })[0];
      var st2 = eignungStufen(lg2, lg2.entdecke);
      document.getElementById("eignung-liste").innerHTML = eignungListe(lg2, lg2.entdecke, lg2.farbe, st2, eignungFilter[lid]);
      ef.querySelectorAll("button[data-stufe]").forEach(function (x) {
        var an = x.getAttribute("data-stufe") === eignungFilter[lid];
        x.classList.toggle("aktiv", an);
        x.setAttribute("aria-pressed", an ? "true" : "false");
      });
      var nb = ef.querySelector('button[data-stufe="' + eignungFilter[lid] + '"]');
      if (nb) nb.focus({ preventScroll: true });
    });

    var form = document.getElementById("fb-form");
    if (form) form.addEventListener("submit", function (ev) { ev.preventDefault(); feedbackAbsenden(form); });

    var sf = document.getElementById("suche-eingabe");
    if (sf) {
      sf.addEventListener("input", function () { document.getElementById("suche-ergebnis").innerHTML = suchErgebnis(sf.value); });
      if (!sf.value && window.matchMedia("(min-width: 800px)").matches) sf.focus();
    }
    var kop = document.getElementById("fb-kopieren");
    if (kop) kop.addEventListener("click", function () {
      var t = alsText(window.Feedback.lesen());
      var st = document.getElementById("fb-liste-status");
      function zeige(msg) { st.hidden = false; st.className = "fb-status info"; st.textContent = msg; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { zeige("In die Zwischenablage kopiert."); }, function () { fallbackKopie(t, zeige); });
      else fallbackKopie(t, zeige);
    });
    var jetzt = document.getElementById("fb-jetzt");
    if (jetzt) jetzt.addEventListener("click", async function () {
      var r = await window.Feedback.sendeWartende();
      route();
      var st = document.getElementById("fb-liste-status");
      if (st) { st.hidden = false; st.className = "fb-status info"; st.textContent = r.gesendet + " abgeschickt, " + r.wartend + " warten noch."; }
    });
  }
  function fallbackKopie(t, zeige) {
    var ta = document.createElement("textarea");
    ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); zeige("In die Zwischenablage kopiert."); } catch (e) { zeige("Kopieren nicht möglich."); }
    document.body.removeChild(ta);
  }

  function zurueckZiel(teile) {
    if (teile[0] === "punkt") { var p = IDX[teile[1]]; if (p) return p.zurueck; }
    if (teile[0] === "parcours") {
      var ziel = "#/";
      D.leagues.forEach(function (lg) { (lg.parcours || []).forEach(function (x) { if (x.id === teile[1]) ziel = "#/level/" + x.level; }); });
      return ziel;
    }
    if (teile[0] === "pfad") return "#/";
    return "#/";
  }

  /* ---------- Feste League-Leiste mit Übersicht ---------- */
  var LEISTE = document.getElementById("league-leiste");
  var UEB_KNOPF = document.getElementById("uebersicht-knopf");
  var UEB = document.getElementById("league-uebersicht");
  function lgId(id) { return D.leagues.filter(function (x) { return x.id === id; })[0] || null; }
  function leagueVonRoute(teile) {
    var lg = null, ort = "", aktuell = null;

    if (teile[0] === "pfad") { lg = lgId(teile[1]); aktuell = "#/pfad/" + teile[1] + "/" + teile[2]; ort = teile[2] === "weiss" ? "Ich weiss" : "Ich entdecke"; }
    else if (teile[0] === "level") {
      D.leagues.forEach(function (l) { l.levels.forEach(function (x) { if (x.id === teile[1]) { lg = l; ort = (x.name !== l.name ? x.name + " · " : "") + "Ich kann"; } }); });
      aktuell = "#/level/" + teile[1];
    } else if (teile[0] === "punkt") {
      var p = IDX[teile[1]];
      if (p) {
        lg = p.league; aktuell = "#/punkt/" + p.id;
        ort = (p.level ? (p.level.name !== lg.name ? p.level.name + " · " : "") + "Ich kann" : p.pfad) + " · " + p.name;
      }
    } else if (teile[0] === "parcours") {
      D.leagues.forEach(function (l) { (l.parcours || []).forEach(function (x) { if (x.id === teile[1]) { lg = l; ort = (x.levelObj ? x.levelObj.name + " · " : "") + x.name; } }); });
      aktuell = "#/parcours/" + teile[1];
    }
    return { lg: lg, ort: ort, aktuell: aktuell };
  }
  function uebersichtHtml(lg, aktuell) {
    var w = lg._wissen;
    function a(href, text) {
      var ist = href === aktuell;
      return '<a href="' + href + '"' + (ist ? ' aria-current="page"' : "") + ">" + esc(text) + (ist ? '<span class="hier">du bist hier</span>' : "") + "</a>";
    }
    var h = '<div class="ueb-kopf"><strong>' + esc(lg.name) + ': ganze League</strong><button type="button" class="ueb-zu" id="ueb-zu" aria-label="Übersicht schliessen">✕</button></div><div class="ueb-inhalt">';
    lg.levels.forEach(function (lv) {
      h += '<div class="ueb-gruppe"><p class="ueb-titel">' + a("#/level/" + lv.id, (lv.name !== lg.name ? lv.name + " · " : "") + "Ich kann") + "</p><ol>";
      lv.punkte.forEach(function (p) { h += "<li>" + a("#/punkt/" + p.id, p.name) + "</li>"; });
      h += "</ol>";
      (lg.parcours || []).filter(function (x) { return x.level === lv.id; }).forEach(function (pc) { h += '<p class="ueb-extra">' + a("#/parcours/" + pc.id, pc.name) + "</p>"; });
      h += "</div>";
    });
    if (lg.id === "rookie") h += '<div class="ueb-gruppe"><p class="ueb-titel">' + a("#/pfad/academy/weiss", "Swiss Snow Academy · Ich weiss") + " · " + a("#/pfad/academy/entdecke", "Ich entdecke") + "</p></div>";
    [["weiss", "Ich weiss"], ["entdecke", "Ich entdecke"]].forEach(function (pair) {
      var arr = w[pair[0]] || [];
      if (!arr.length) return;
      h += '<div class="ueb-gruppe"><p class="ueb-titel">' + a("#/pfad/" + w.id + "/" + pair[0], pair[1] + (w !== lg ? " (" + w.name + ")" : "")) + "</p><ol>";
      arr.forEach(function (p) { h += "<li>" + a("#/punkt/" + p.id, p.name) + "</li>"; });
      h += "</ol></div>";
    });
    if (lg.id === "academy") h += '<div class="ueb-gruppe"><p class="ueb-titel">' + a("#/level/rookie", "Academy Rookie · Ich kann") + "</p></div>";
    return h + "</div>";
  }
  function hoeheSetzen() {
    var oben = document.getElementById("oben");
    if (oben) document.documentElement.style.setProperty("--oben-h", oben.offsetHeight + "px");
  }
  function uebersichtSetzen(offen) {
    UEB.hidden = !offen;
    UEB_KNOPF.setAttribute("aria-expanded", offen ? "true" : "false");
  }
  function leisteAktualisieren(teile) {
    var s = leagueVonRoute(teile);
    document.body.className = document.body.className.replace(/\s*league-\w+/g, "");
    uebersichtSetzen(false);
    var home = document.querySelector(".home-knopf");
    if (!teile.length) home.setAttribute("aria-current", "page"); else home.removeAttribute("aria-current");
    if (!s.lg) { LEISTE.hidden = true; hoeheSetzen(); return; }
    var lg = s.lg;
    document.body.classList.add("league-" + lg.farbe);
    LEISTE.hidden = false;
    LEISTE.className = "league-leiste " + lg.farbe;
    document.getElementById("standort").innerHTML = "<strong>" + esc(lg.name) + "</strong>" + (s.ort ? '<span class="standort-ort">' + esc(s.ort) + "</span>" : "");
    UEB.innerHTML = uebersichtHtml(lg, s.aktuell);
    var zu = document.getElementById("ueb-zu");
    if (zu) zu.addEventListener("click", function () { uebersichtSetzen(false); UEB_KNOPF.focus(); });
    hoeheSetzen();
  }
  UEB_KNOPF.addEventListener("click", function () { uebersichtSetzen(UEB.hidden); });
  UEB.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    uebersichtSetzen(false);
    if (a.getAttribute("href") === location.hash) window.scrollTo(0, 0);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !UEB.hidden) { uebersichtSetzen(false); UEB_KNOPF.focus(); } });
  window.addEventListener("resize", hoeheSetzen);

  /* ---------- Netz / Updates ---------- */
  function netzAnzeigen() {
    document.getElementById("netz-hinweis").hidden = navigator.onLine;
    document.querySelectorAll(".video-offline").forEach(function (x) { x.hidden = navigator.onLine; });
    hoeheSetzen();
  }
  window.addEventListener("online", function () {
    netzAnzeigen();
    if (window.Feedback.zielBereit()) window.Feedback.sendeWartende();
  });
  window.addEventListener("offline", netzAnzeigen);

  function swStarten() {
    if (!("serviceWorker" in navigator)) return;
    var hatte = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      reg.update().catch(function () {});
      reg.addEventListener("updatefound", function () {
        var neu = reg.installing;
        if (!neu) return;
        neu.addEventListener("statechange", function () {
          if (neu.state === "installed" && hatte) document.getElementById("update-hinweis").hidden = false;
        });
      });
    }).catch(function () {});
    var neuLaden = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (neuLaden) return;
      neuLaden = true;
      location.reload();
    });
    document.getElementById("update-knopf").addEventListener("click", function () {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg && reg.waiting) reg.waiting.postMessage({ typ: "uebernehmen" });
        else location.reload();
      });
    });
  }

  async function start() {
    try {
      var r = await fetch("data/inhalt.json");
      D = await r.json();
    } catch (e) {
      APP.innerHTML = "<h1>Inhalte konnten nicht geladen werden</h1><p>Bitte die Seite neu laden.</p>";
      return;
    }
    indexAufbauen();
    document.getElementById("hinweis-text").textContent = D.meta.hinweis;
    document.getElementById("version-text").textContent = "Version " + D.meta.appVersion;
    await window.Feedback.ladeZiel();
    window.addEventListener("hashchange", route);
    netzAnzeigen();
    route();
    swStarten();
    if (navigator.onLine && window.Feedback.zielBereit()) window.Feedback.sendeWartende();
    window.App = { daten: D, index: IDX };
  }
  start();
})();
