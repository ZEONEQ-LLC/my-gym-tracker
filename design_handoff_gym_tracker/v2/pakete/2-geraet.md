# Paket 2: Gerät ablesen, einzelnes Training

Bild 02. Muster: `ScreenDetail` in `components/gt/screens.tsx`.

Der Screen hat eine Aufgabe: Du stehst am Gerät, hältst das Handy auf Armlänge und liest ab.

## `app/uebung/[id]/page.tsx`

**Kopf**
- `ScreenHeader title={vm.name} reveal`, rechts `IconButton icon="einstellungen" label="Einstellungen bearbeiten" tone="fill" href={editHref}`.
- Darunter `ScreenTop joined` mit einer Zeile `gt-detail__id`: links `label` «Beine & Rumpf, Ziel 3 × 10» und `h1.screen-title`, rechts `PhotoSlot size={64}`.
- Varianten als `SegmentedControl` über den Einstellungen. Bei mehr als drei Varianten `ChoiceChips`, sonst wird es bei 320px zu eng.
- `SettingsPlate` mit den Werten der Variante. `onEdit` führt zu `editHref`, der leere Zustand steckt in der Komponente.
- `LastSession` mit dem letzten Training der Variante. Ohne Training fällt sie weg.

**Inhalt**
- Notiz als `p.text.gt-detail__note`, ohne Titel.
- «Letzte 6 Trainings» mit `ProgressBars`, rechts ein `DeltaChip` mit der Differenz zwischen erstem und letztem Balken. Ab zwei Trainings. Der Titel nennt die echte Anzahl.
- «Verlauf» mit `SessionEntry` in `gt-list`: Datum, Titel ist der Abstand («vor 5 Tagen»), Notiz, `href` zum Training.
- Noch kein Training: ein Satz in `text gt-dim`: «Noch kein Training eingetragen.»
- Unten `StickyCta` «Training eintragen». Bei einer archivierten Übung `Notice title="Archiviert"` im Inhalt und «Aus dem Archiv zurückholen» als Knopf.

**Foto**
- Ohne Foto öffnet `PhotoSlot` direkt die Dateiauswahl.
- Mit Foto öffnet es ein `Sheet` «Foto vom Gerät» mit «Ersetzen» und «Entfernen».
- `downscaleImage` und das versteckte Dateifeld aus `PhotoUpload` übernehmen. Kann ein Bild nicht gelesen werden, sagt das eine `Notice`. Heute passiert dann nichts.

**`vmDetail` in `selectors.ts`** liefert Daten statt fertiger Texte:
- `history`: `{ id, day, month, rel, note, sets }` mit den Sätzen als `SetEntry[]`
- `bars`: `{ label, kg }[]`, dazu `delta: { kind, text }`. Die Regel dafür steht schon in `vmProgress`, zieh sie in eine gemeinsame Funktion.
- `goal`: «3 × 10»

## `app/uebung/[id]/training/[entryId]/page.tsx`

- `ScreenHeader title={vm.dateLong} reveal`, `ScreenTop joined` mit `label` «Beinpresse» (bei Varianten «Leg curl / extension, Leg curl»), `h1.screen-title` mit dem Datum und darunter `label` mit dem Abstand.
- Sätze als `StatRow`: Name «Satz 1», Wert «12 ×» und `LoadNumber size="lg"`.
- «Dieses Training»: `StatRow` für «Höchstes Gewicht» und «Total bewegt». Die Anzahl Sätze sieht man, sie braucht keine eigene Zeile.
- Notiz wie oben.
- «Training löschen» als `Button variant="ghost" icon="loeschen"`. Rückfrage im `Sheet`: «Training vom 12. Juni löschen?», «Die drei Sätze verschwinden aus Verlauf und Statistik. Das lässt sich nicht rückgängig machen.», Knöpfe «Behalten» und «Löschen» (`danger`, `busy`).
- Unten `StickyCta` «Training bearbeiten».

## Prüfen

- Die drei Einstellungen und das letzte Gewicht sind ohne Scrollen sichtbar, auch bei 320 × 568.
- Wechsel der Variante ändert Einstellungen, letztes Mal, Balken und Verlauf zusammen.
- Eine Einstellung mit langem Wert («5, an Brust») bricht nicht aus.
- Nach dem Löschen geht es zurück, und der Verlauf stimmt.
