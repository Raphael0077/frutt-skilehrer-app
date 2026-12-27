/* Service Worker: App offline nutzbar, Updates kommen zuverlässig an.
   Bei jeder Veröffentlichung VERSION erhöhen. */
var VERSION = "0.3.23-test";
var CACHE = "bp-frutt-" + VERSION;
var DATEIEN = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/app.css",
  "./js/app.js",
  "./js/feedback.js",
  "./data/inhalt.json",
  "./data/feedback-ziel.json",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./media/kopf-melchsee-frutt.jpg"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(DATEIEN.map(function (d) {
      return fetch(new Request(d, { cache: "reload" })).then(function (r) {
        if (!r.ok) throw new Error("Nicht ladbar: " + d);
        return c.put(d, r);
      });
    }));
  }));
  // Nicht automatisch übernehmen: Die Seite zeigt «Neue Version verfügbar» und übernimmt erst auf Tippen.
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("bp-frutt-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (e) {
  if (e.data && e.data.typ === "uebernehmen") self.skipWaiting();
});

function ausCache(req) {
  return caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (r) {
      if (r) return r;
      if (req.mode === "navigate") return c.match("./index.html");
      return Response.error();
    });
  });
}

function netzZuerst(req) {
  return fetch(req, { cache: "no-cache" }).then(function (r) {
    if (r && r.ok && r.type === "basic") {
      var kopie = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req.mode === "navigate" ? "./index.html" : req, kopie); });
    }
    return r;
  }).catch(function () { return ausCache(req); });
}

function cacheZuerst(req) {
  return caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (r) {
      if (r) return r;
      return fetch(req).then(function (n) {
        if (n && n.ok) { var k = n.clone(); c.put(req, k); }
        return n;
      });
    });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;                      // Feedback-POST nie abfangen
  if (req.headers.has("range")) return;                   // Teil-Anfragen (Video auf iPhone/Android) direkt vom Netz
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;       // fremde Server nicht anfassen
  if (req.mode === "navigate" || req.destination === "document") { e.respondWith(netzZuerst(req)); return; }
  // Code, Gestaltung und Inhalte: zuerst Netz (aktuell), sonst Cache (offline)
  if (/\.(html|css|js|json|webmanifest)$/.test(url.pathname) || /\/$/.test(url.pathname)) { e.respondWith(netzZuerst(req)); return; }
  e.respondWith(cacheZuerst(req));
});
