# Paket 5: Verlauf

Bild 06. Muster: `ScreenVerlauf`. Kein Dashboard: eine Zahl im Kopf, darunter Listen.

## Kopf

`ScreenTop title="Verlauf"` mit dem grössten Zuwachs, gross: «Beinpresse», «+15 kg», «seit dem 7. Mai».

- Neuer Wert `gain` in `vmProgress`: die Übung oder Variante mit der grössten positiven Differenz zwischen erstem und letztem Training. Bei Gleichstand die mit mehr Trainings.
- Gibt es keinen Zuwachs, steht dort die Anzahl: «Trainingstage», «41», «seit dem 7. Mai».
- `−` oder «Rückgang» steht nie im Kopf.

## Fortschritt

- `StatRow` mit Name, `LoadNumber` und `DeltaChip`. Höchstens sechs Zeilen wie heute.
- **Fehler beheben:** Bei Übungen mit Varianten vergleicht `vmProgress` heute alle Trainings miteinander. Aus Leg extension 20 kg und Leg curl 22.5 kg wird so ein Zuwachs von 2.5 kg, den es nicht gibt. Neu hat jede Variante eine eigene Zeile mit ihrem Namen.
- Texte im Chip: «15 kg», «2.5 kg», «gehalten», «neu». Pfeil und Richtung kommen aus `kind`, Screenreader hören «plus» und «minus».

## Rhythmus und Anzahl

- «Trainingstage pro Woche» mit `WeekRhythm`, acht Wochen, `label` ist die Kalenderwoche (ISO, neuer Helfer in `date.ts`). Das Ziel bleibt 2.
- «Anzahl Trainings» mit drei `StatRow`: «Diese Woche», «Total», «Wochen in Serie». Ohne Flamme, ohne Lob, ohne Tadel.

## Alle Trainings

- `SessionEntry` in `gt-list`: Datum, Name der Übung (mit Variante), Sätze, `href`. `max` ist die Bestleistung dieser Übung oder Variante.
- Zuerst 20, dann «Weitere anzeigen» als `secondary`.

## Leer

`EmptyState` «Noch kein Training» mit «Trag dein erstes Training ein, dann siehst du hier, was sich verändert.» und dem Knopf «Zu den Übungen».

## Prüfen

- Konto ohne Training, mit einem Training, nur mit Rückgängen, mit Varianten.
- Jahreswechsel bei den Kalenderwochen (KW 53 und 1).
- Ab 720px stehen die Listen mehrspaltig und bleiben lesbar.
