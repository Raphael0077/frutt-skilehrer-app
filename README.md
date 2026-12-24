# Snow League Melchsee-Frutt – Web-App (Testversion)

Hilfsmittel für die Skilehrerinnen und Skilehrer der Skischule Melchsee-Frutt, aufgebaut wie das Booklet der Swiss Snow League: Übersicht → Level → Punkt. Zu jedem Punkt gibt es Informationen und Ideen sowie ein Feld «Feedback oder Idee».

> Testversion · internes Hilfsmittel der Skischule Melchsee-Frutt · kein offizielles Produkt von Swiss Snowsports

Stand: Version 0.3.1-test. Alle Levels und Pfade (Kids Village, Blue League, Red League, Academy Rookie, Swiss Snow Academy) sind mit Inhalten gefüllt: Übungen und Spielformen, bei «Ich weiss» zusätzlich Erklärung, «Kurz gemerkt» und Quiz, bei «Ich entdecke» der Aufbau in Stufen. Die Blue League enthält zusätzlich 3 Parcours.

## Aufbau der Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Grundgerüst der Seite (Kopf, Inhalt, Fuss) |
| `css/app.css` | Gestaltung, Farben der Leagues, Handy- und PC-Ansicht |
| `js/app.js` | Navigation (Hash-Routing) und Aufbau der Seiten |
| `js/feedback.js` | Feedback speichern, zwischenspeichern und senden |
| `data/inhalt.json` | **Alle Inhalte**: Leagues, Levels, Punkte, Texte, Notfallnummern |
| `data/feedback-ziel.json` | **Ziel für das Feedback** (Google-Formular) |
| `sw.js` | Service Worker: Offline-Nutzung und Updates |
| `manifest.webmanifest`, `icons/` | Damit die App auf dem Handy-Startbildschirm abgelegt werden kann |
| `robots.txt`, `.nojekyll` | Keine Indexierung durch Suchmaschinen; GitHub Pages liefert alle Dateien unverändert aus |

Es gibt keine externen Bibliotheken, Schriften, Tracker oder CDNs.

## Inhalte ändern

Alle Texte stehen in `data/inhalt.json`.

- **Punkt mit Inhalt**: Ein Punkt hat eine feste `id` (z. B. `blue-king-3`) und einen `name` (offizieller Skill-Name). Mögliche Felder:
  - `kurz`: «Das Wichtigste» (gelber Kasten oben)
  - `ziel`, `situation`, `hinweis`
  - `uebungen`: Liste «Übungen und Spielformen», je Eintrag `{"name": "Name der Übung", "text": "kurze Anleitung"}` (der Name wird fett angezeigt)
  - `wissen`: Liste «Wissen zum Thema»
  - `erklaerung`: Liste von Absätzen «Erklärung zum Vorlesen und Erzählen» (für «Ich weiss») bzw. «So erkläre ich es» (für «Ich entdecke»)
  - `gemerkt`: Liste «Kurz gemerkt» (für «Ich weiss»)
  - `fehler`: Liste mit `{"f": "Fehler", "k": "Korrektur"}`
  - `bilder`: Liste «Technik- und Methodik-Tipps»
  - `gelaende`, `frutt`: «Frutt-Tipp»
  - `sicherheit`: «Sicherheit und Organisation»
  - `stufen`: Liste mit `{"stufe": "Blue Star", "text": "…"}` (Entdecker-Skills), dazu `stufentipp`
  - `fragen`: Liste mit `{"q": "Frage", "a": "Antwort"}` («Quiz für die Gruppe» bei «Ich weiss»)
  - `weiter`: «Passt dazu»
- **Punkt ohne Inhalt**: nur `{"id": "…", "name": "…"}`. Die Seite zeigt dann «Die Inhalte zu diesem Punkt folgen noch.» und das Feedbackfeld. Sobald eines der Inhaltsfelder ausgefüllt ist, wird der Inhalt angezeigt.
- Leere Abschnitte werden automatisch weggelassen.
- **Wichtig**: Eine `id` nach dem Ausfüllen nicht mehr ändern. Sie wird beim Feedback mitgeschickt und verbindet die Rückmeldungen mit dem Punkt.
- Texte in JSON: Anführungszeichen im Text als `\"` schreiben, für Kinderzitate «…» verwenden. Schweizer Schreibweise verwenden: immer «ss».
- Nach jeder Änderung, die veröffentlicht wird, in `sw.js` die `VERSION` erhöhen (und gleich in `meta.appVersion` in `data/inhalt.json`). So erhalten alle Geräte die neue Fassung.

Die Datei muss gültiges JSON bleiben (Kommas zwischen Einträgen, keine Kommas nach dem letzten Eintrag). Prüfen z. B. mit einem JSON-Prüfer oder mit `python3 -m json.tool data/inhalt.json`.

## Feedback-Ziel einrichten (Google-Formular)

1. Ein Google-Formular mit diesen Fragen anlegen (Kurzantwort oder Absatz): Level, Punkt, Punkt-ID, Art, Text, Name, App-Version.
2. Das Formular muss Antworten **ohne** Google-Anmeldung annehmen (keine Einschränkung auf eine Organisation, keine E-Mail-Erfassung). Die Antworten mit einer Google-Tabelle verknüpfen.
3. Die Formular-ID ablesen: In der Adresse `https://docs.google.com/forms/d/e/<FORMULAR-ID>/viewform` ist es der lange Teil zwischen `/d/e/` und `/viewform`.
4. Die `entry`-Nummern der Felder ablesen: Formular als Vorschau öffnen, Seitenquelltext anzeigen und nach `entry.` suchen (jede Frage hat eine Nummer wie `entry.123456789`).
5. In `data/feedback-ziel.json` eintragen: `formularId`, die Nummern unter `felder` und zuletzt `"aktiv": true`.
6. Veröffentlichen, einen Testeintrag senden und in der Tabelle prüfen, ob er angekommen ist.

Stand: eingerichtet und aktiv.

Solange `aktiv` auf `false` steht oder die Angaben fehlen, sendet die App nichts. Sie speichert den Eintrag auf dem Gerät und sagt klar, dass das Senden noch nicht aktiv ist.

Hinweise zum Verhalten:
- Die App sendet an Google im Modus «no-cors». Dadurch kann sie die Antwort von Google nicht lesen und **nicht bestätigen, dass der Eintrag angekommen ist**. Die Meldung sagt deshalb «abgeschickt», nicht «angekommen». Kontrolle erfolgt in der Tabelle.
- Ohne Netz wird der Eintrag auf dem Gerät gespeichert und gesendet, sobald wieder eine Verbindung besteht (beim nächsten Öffnen der App oder wenn das Netz zurückkommt).
- Unter «Meine Feedback-Einträge» sieht jede Person die Einträge **ihres eigenen Geräts** und kann sie als Text kopieren. Das ist kein gemeinsamer Posteingang.
- Gesendete Einträge bleiben als Kopie auf dem Gerät, bis der Browser-Speicher gelöscht wird.

## Lokal ansehen

Die Seite braucht einen kleinen Webserver (nicht per Doppelklick öffnen). Im Ordner der App z. B.:

```
python3 -m http.server 8000
```

Dann `http://localhost:8000/` öffnen. Für den Test im Unterpfad (wie bei GitHub Pages) den Ordner in einen Unterordner legen und `http://localhost:8000/<repo>/` öffnen.

## Veröffentlichen (GitHub Pages)

Den Inhalt dieses Ordners in das Repository laden und unter «Settings → Pages» den Branch (z. B. `main`, Ordner `/`) wählen. Alle Pfade sind relativ, die Navigation läuft über `#/…`; die App funktioniert deshalb auch unter `https://<konto>.github.io/<repo>/`.
