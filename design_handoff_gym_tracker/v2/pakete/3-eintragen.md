# Paket 3: Training eintragen und bearbeiten

Bilder 03 und 04. Muster: `ScreenEintragen`. Hier sind die Hände müde und die Pause kurz. Jeder Tipp zählt.

## `components/exercise/session-fields.tsx`

- **Varianten** oben als `SegmentedControl`, ab vier als `ChoiceChips`. Was beim Wechsel passiert, entscheidet weiter der Screen.
- **Sätze** als `SetRow` in `gt-list`. Ein Satz ist aktiv, beim Öffnen der erste. Antippen macht ihn aktiv und zeigt −2.5, +2.5 und «Stapel».
  - `reps` und `weight` bleiben Text wie im Entwurf.
  - `max` ist die Bestleistung der Übung oder Variante. Liegt die Eingabe darüber, gilt die Eingabe.
  - `onRemove` nur, wenn es mehr als einen Satz gibt.
- **«Satz hinzufügen»** kopiert Wiederholungen und Gewicht des letzten Satzes und macht den neuen aktiv. Bisher blieb die Anzahl leer.
- **Stapel** im `Sheet` mit `PinStack`: Titel «Satz 2», `aside` zeigt das Gewicht als `LoadNumber`, der Knopf heisst «Übernehmen».
  - Platten: `stackOf(5, bis, 5)`, `bis` ist 75 oder das Anderthalbfache der Bestleistung, auf 5 gerundet, je nachdem, was höher ist.
  - Beim Öffnen steht der Pin in der Mitte des Sheets. Der Effekt dafür steht in `ScreenEintragen`.
  - Ein Gewicht zwischen zwei Platten (22.5) bleibt stehen, bis man den Pin bewegt.
- **Datum** ist meistens heute. Darum kein Feld im Inhalt: rechts im `ScreenHeader` sitzt `IconButton icon="kalender"` mit `label="Datum ändern, heute"`. Es öffnet ein `Sheet` «Datum» mit `TextField type="date"`. Der Untertitel sagt, was gilt: «Beinpresse, heute» oder «Beinpresse, 12. Juni».
- **Notiz** heisst «Was soll beim nächsten Mal anders sein?».

## Die zwei Screens

- Titel «Training eintragen» und «Training bearbeiten», `backLabel="Abbrechen"`.
- `StickyCta` «Sichern»: während des Speicherns `busy` und «Sichert», damit ein zweiter Tipp keinen zweiten Eintrag macht. `StickyCta` bekommt dafür eine Prop `busy`.
- **Neu: Fehler beim Speichern.** Heute geht eine fehlgeschlagene Speicherung unter. Neu bleibt der Screen stehen, und über dem Knopf steht `Notice kind="error"` «Sichern hat nicht geklappt» mit «Deine Eingaben bleiben stehen. Prüfe die Verbindung.» und «Nochmals versuchen».
- Danach geht es wie bisher zurück, und die Karte in der Liste ist gehoben.

## Prüfen

- Einen Satz vom letzten Mal um 2.5 kg erhöhen und sichern: höchstens drei Tipps ab der Liste.
- Komma und Punkt gehen beide («22,5»).
- Offline sichern: Meldung, Eingaben stehen noch, danach klappt es.
- Doppelt tippen auf «Sichern» gibt einen Eintrag.
- Die Bildschirmtastatur verdeckt das aktive Feld nicht.
- Beim Bearbeiten behält ein Training einer archivierten Variante seine Variante (`variantOptionsForEntry`).
