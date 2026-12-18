# Paket 4: Einstellungen, neue Übung, Varianten, Archiv

Bild 05. Muster: `ScreenEinstellen`.

## Gemeinsam: `components/exercise/settings-fields.tsx`

Einstellungen und neue Übung nutzen den gleichen Baustein für die Eigenschaften (`ParamDraft[]`).

- Pro Eigenschaft eine `SettingRail` oder ein `TextField`. Welche, entscheidet der Wert:

| Wert | Baustein |
| --- | --- |
| ganze Zahl 1 bis 8 | Schiene 1 bis 8 |
| 9 oder 10 | Schiene 1 bis 10 |
| ein Buchstabe A bis H | Schiene A bis H |
| alles andere, auch leer | `TextField` mit dem Namen als Label |

- **Die Schiene darf sich beim Ziehen nicht ändern.** Leg die Stufen einmal fest, wenn der Entwurf entsteht oder eine Eigenschaft dazukommt, nicht bei jedem Rendern. Sonst springt sie, wenn jemand von 9 auf 7 zieht. Die Regel als reine Funktion nach `lib/domain/drafts.ts`, das Ergebnis als Feld im `ParamDraft`.
- Der Stift an der Schiene (`onEdit`) öffnet ein `Sheet` mit Name, Wert und «Entfernen». Neben einem `TextField` steht dafür ein `IconButton icon="bearbeiten"`.
- «Eigenschaft hinzufügen» öffnet das gleiche `Sheet` leer. Beispiele als Platzhalter: «Sitz», «4».
- Gespeichert wird Text wie bisher (`settings: Record<string, string>`). Die Reihenfolge bleibt.
- Ein Name, den es schon gibt, zeigt den Fehler am Feld. Heute überschreibt die zweite Zeile still die erste.

## `einstellungen/page.tsx`

- `ScreenHeader title="Einstellungen" subtitle="Ruderzug / Brustpresse, Ruderzug" backLabel="Abbrechen"`. Die Variante kommt aus der Adresse. Der `SegmentedControl` im Bild fällt weg, weil ein Wechsel ungesicherte Eingaben verlieren würde.
- Eigenschaften in `gt-card gt-card--rails`, dann «Ziel» mit zwei `Stepper` (Sätze 1 bis 10, Wdh 1 bis 50), dann «Zu beachten» als mehrzeiliges `TextField`.
- «Varianten verwalten» als `Button variant="ghost"` mit `href`.
- `ArchiveActions`: Knöpfe als `ghost`, Rückfragen im `Sheet`. Texte bleiben, Knöpfe heissen «Behalten» und «Archivieren» oder «Löschen». Löschen gibt es weiter nur ohne Trainings.
- «Sichern» mit `busy` und Fehlermeldung wie in Paket 3.

## `uebung/neu/page.tsx`

Reihenfolge nach Wichtigkeit, der Name reicht zum Speichern:

1. `TextField` «Name», Platzhalter «Beinpresse»
2. Foto: `PhotoSlot` mit «Foto vom Gerät, wenn du magst.»
3. «Kategorie» als `ChoiceChips`, letzte Wahl «Eigene …» zeigt ein Feld
4. Einstellungen wie oben
5. «Ziel» mit zwei `Stepper`
6. «Zu beachten»
7. «Varianten hinzufügen» als `ghost`. Danach erscheinen die Felder. Wer alle entfernt, hat wieder eine Übung ohne Varianten. Der Schalter fällt weg.

Der Knopf heisst «Übung anlegen». Die Prüfung `canSave` bleibt.

## `varianten/page.tsx`

- Pro Variante eine `gt-card`: Name als `title`, Anzahl Trainings als `caption`, darunter «Umbenennen», «Eigene Übung», «Entfernen» als kleine `ghost`-Knöpfe, die bei 320px umbrechen.
- Umbenennen, Entfernen, Abtrennen und Hinzufügen kommen ins `Sheet`. Hinweise und Regeln bleiben Wort für Wort, sie erklären, was mit den Trainings passiert.
- Erfolg nach dem Abtrennen: `Notice kind="success"` mit «Öffnen».

## `archiv/page.tsx`

- Einleitung als `text gt-dim`, dann Karten mit Foto, Name, Anzahl und «Zurückholen» (`secondary`, `busy`).
- Leer: `EmptyState` «Nichts im Archiv» mit «Archivierte Übungen findest du hier wieder.»

## Prüfen

- Werte aus dem Alltag: «4», «10», «B», «breit», «5, an Brust», leer.
- Schiene mit Finger, Maus und Pfeiltasten.
- Eigenschaft umbenennen behält den Wert.
- Neue Übung nur mit Namen anlegen, dann mit zwei Varianten und drei Eigenschaften.
- Variante mit Trainings entfernen und zurückholen, abtrennen, umbenennen: Verlauf stimmt danach.
