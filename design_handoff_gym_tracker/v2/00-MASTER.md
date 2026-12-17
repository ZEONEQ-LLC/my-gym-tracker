# Gym Tracker, Design v2: Übergabe an Claude Code

Ziel: `my-gym-tracker` bekommt das neue Design-System, die neue Landingpage und läuft als WebApp vom Homescreen. Funktionen und Daten bleiben, wie sie sind.

Stand der Vorlage: `main` bei `c4eef25` (#30). Das Fundament, die Landingpage, der App-Rahmen und die Übungsliste sind schon gebaut und liegen als Patches in `start/`. Die übrigen Screens baust du nach demselben Muster.

## Inhalt

| Wo | Was |
| --- | --- |
| `pakete/` | Arbeitspakete 1 bis 9, der Reihe nach |
| `PROMPTS.md` | Was A-Lee dir pro Block schickt |
| `design/README.md` | Regeln für Farbe, Schrift, Form, Bewegung, Stimme. **Vor dem ersten Screen lesen.** |
| `design/Umsetzung.md` | Design-System in Next.js und Tailwind, alte und neue Namen |
| `design/Komponenten.md`, `design/index.d.ts` | Was jede Komponente braucht und wann man sie nimmt |
| `design/WebApp.md`, `design/Landingpage.md` | Homescreen, Safe Areas, Effekte |
| `bilder/` | So sollen die Screens aussehen, links Tag, rechts Nacht |
| `start/` | Vier Patches für Paket 1. Wird nicht eingecheckt (`.gitignore`). |

In den Bildern 09 und 10 ist der schwarze Teil der Landingpage die angeheftete Scroll-Szene. Wie sie sich bewegt, siehst du nur im Browser unter `/willkommen`.

## Schon entschieden (A-Lee, 17.12.2026)

Das ist abgemacht und braucht keine Rückfrage:

- Fünf Farben plus Schwarz und Weiss, geschlechtsneutral. Keine sechste Farbe, keine Tönungen.
- Die Wahl der Akzentfarbe im Profil fällt weg. Spalte und Feld bleiben in den Daten.
- Die App ist kostenlos. Auf der Seite steht «kostenlos», nie «für immer kostenlos».
- Der Abschnitt «Angefangen hat es auf Papier» bleibt, ohne Namen eines Centers und ohne Angaben zur Gesundheit.
- Gerätefotos erscheinen schwarz-weiss, gespeichert bleibt die Farbe.
- Das Design darf nicht nach Baukasten aussehen. Keine Verläufe, kein Glas, keine Emojis, keine Kacheln mit grossen Zahlen, keine Labels in Grossbuchstaben.

## Ablauf

Die Arbeit läuft auf dem Branch **`design-v2`**, nicht auf `main`. Ein Merge auf `main` geht sofort live, und halb umgebaut sieht die App schlecht aus.

1. `design-v2` von frischem `main` abzweigen.
2. Pro Paket ein Branch und ein PR **mit Ziel `design-v2`**. Checks, `tester` und `reviewer-code` wie in `CLAUDE.md`. Diese PRs mergst du selbst.
3. Nach jedem Block die Preview von `design-v2` nennen, dazu den kurzen Bericht.
4. Kommt auf `main` etwas Neues dazu, `main` in `design-v2` mergen, nicht rebasen.
5. Der PR `design-v2` nach `main` ist die Ausnahme von «Claude Code merges its own PRs»: **Er wartet auf das OK von A-Lee.** Öffne ihn als Draft mit dem Titel «Design v2 (nicht mergen ohne OK von A-Lee)».

Auf Previews lassen sich zwei Dinge nicht prüfen: Passkeys (nur unter der Hauptadresse) und die Installation auf Android (das Manifest liegt hinter dem Schutz von Vercel). Beides steht in Paket 9 für die Zeit nach dem Livegang. Den Schutz nicht umgehen.

## Reihenfolge

| Block | Paket | Inhalt | Aufwand |
| --- | --- | --- | --- |
| A | 1 Start | Vier Patches einspielen: Fundament, Landingpage und Wege, Rahmen und Übungsliste | klein |
| A | 2 Gerät | Gerät ablesen, einzelnes Training | mittel |
| A | 3 Eintragen | Eintragen und Bearbeiten, Stapel | mittel |
| B | 4 Einstellen | Einstellungen, neue Übung, Varianten, Archiv | gross |
| B | 5 Verlauf | Fortschritt, Rhythmus, alle Trainings | mittel |
| B | 6 Profil | Profil, Passkeys, Konto löschen | klein |
| C | 7 Konto | Login, Registrieren, Passwort, Bestätigen, Rechtliches | mittel |
| C | 8 WebApp | Hinweis zum Homescreen, Statusleiste | klein |
| C | 9 Abnahme | Altes entfernen, alles prüfen, PR nach `main` | mittel |

Es braucht keine Migration und kein SQL.

## Regeln für jeden Screen

1. **Erst `components/gt`, dann eigenes Markup.** Fehlt etwas, erweitere die Komponente dort mit einer kleinen Prop. Das Muster für ganze Screens steht in `components/gt/screens.tsx`, das für echte Daten in `app/(shell)/page.tsx`.
2. **Farben nur über die acht Tokens.** Auf `accent` und `stage` steht Schwarz. Orange ist keine Textfarbe.
3. **Pro Screen ein oranger Knopf**, unten in `StickyCta` oder `ActionBar`.
4. **Jeder Screen beginnt in Aqua**: `ScreenTop` bei den Tabs, `ScreenHeader` bei geöffneten Screens.
5. **kg laufen über `LoadNumber`.** `max` ist die eigene Bestleistung in dieser Übung oder Variante, überall gleich gerechnet.
6. **Rückfragen kommen in ein `Sheet`.** Der Titel ist die Frage, die Knöpfe sind die Antworten («Behalten», «Löschen»).
7. **Jedes Speichern hat drei Zustände:** normal, beschäftigt (`busy`, «Sichert»), fehlgeschlagen (`Notice` mit Grund, Eingaben bleiben stehen). Heute fehlen die letzten zwei an mehreren Stellen.
8. **Ableitungen gehören in `lib/domain/selectors.ts`**, die View-Models liefern die Namen der Props.
9. **Logik bleibt.** Entwürfe, Varianten-Regeln, Repository und Auth nicht umbauen. Nur die Oberfläche wechselt, ausser ein Paket sagt es anders.
10. **Texte**: kurz, per Du, Schweizer «ss» und « », Dezimalpunkt. Keine Ausrufezeichen, keine Trennpunkte zwischen Angaben, keine Pfeile in Knöpfen.

## Fertig heisst

Für jedes Paket, zusätzlich zur Arbeitsschleife in `CLAUDE.md`:

- Der Screen entspricht dem Bild, in Tag und Nacht, bei 320, 390 und 1280px. Kein seitliches Scrollen.
- Laden, leer, Fehler und lange Namen sind angeschaut («Ruderzug / Brustpresse am Kabelzug»).
- Mit der Tastatur bedienbar, der Fokus ist sichtbar, Trefferflächen sind mindestens 48px.
- Die Konsole ist sauber: keine Fehler, keine Hydration-Warnung, keine CSP-Meldung.
- Keine festen Farben mehr in den angefassten Dateien.

## Nur A-Lee

- [ ] Nach jedem Block die Preview auf dem eigenen Handy anschauen.
- [ ] OK für den PR nach `main`.
- [ ] **Vor dem Livegang:** Die Landingpage lädt Fremde ein. Darum müssen die Angaben `LEGAL_*` in Vercel stehen und Befund 1 aus `docs/AUDIT.md` erledigt sein (Resend als SMTP, Vorlagen, «Confirm email» in Supabase).
- [ ] Nach dem Livegang auf einem echten iPhone und einem Android-Gerät installieren (Liste in Paket 9).
- [ ] Gerätefotos in guter Qualität, die Beinpresse zuerst. Die Seite geht auch ohne.

## Später, nicht in dieser Runde

- **Fotos in besserer Qualität:** Supabase Storage statt Data-URL, mit Migration. Siehe «Umsetzung», Abschnitt «Fotos in besserer Qualität».
- **Liste und Gerät nebeneinander ab 1080px** (Bild 08). Die App hat dafür getrennte Routen, das wäre ein eigener Umbau. Bis dahin stehen geöffnete Screens auf dem Computer als Spalte in der Mitte.
