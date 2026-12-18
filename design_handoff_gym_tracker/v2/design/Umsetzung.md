# Umsetzung in Next.js und Tailwind

Es gibt acht Farb-Tokens für fünf Farben plus Schwarz und Weiss. Sie heissen wie im Repo `my-gym-tracker`, der Rest fällt weg. Alles auf dieser Seite ist in einer Kopie des Repos gebaut und mit Lint, Typecheck und Build geprüft.

## Tokens in `app/globals.css`

`tokens.css` bringt die Werte für beide Themes. Tailwind verweist nur darauf:

```css
@import "tailwindcss";
@import "./tokens.css";
@import "../components/gt/gt.css";

@theme inline {
  --color-accent: var(--accent);
  --color-on-accent: var(--on-accent);
  --color-stage: var(--stage);
  --color-app: var(--app);
  --color-surface: var(--surface);
  --color-ink: var(--ink);
  --color-ink-2: var(--ink-2);
  --color-line: var(--line);
}
```

## Theme

Das Theme folgt dem Gerät, ohne Script und ohne Flackern: `tokens.css` setzt die Nachtwerte in `@media (prefers-color-scheme: dark)` für `:root:not([data-theme])`. `data-theme` auf einem Element setzt das Theme für diesen Bereich fest. Kopfflächen und erledigte Platten sind immer `light`.

## Schriften

Beide liegen als Dateien in `app/fonts/` und kommen über `next/font/local`. `next/font/google` geht auch, dann braucht Anybody `axes: ["wdth"]`. Nie einzelne Schnitte laden, sonst fehlen die Achsen, mit denen die Zahlen schwerer werden.

## Links

Komponenten mit `href` rendern über den `LinkContext`. In Next.js steht einmal im Layout `<LinkContext.Provider value={Link}>`, danach laufen `Button`, `ExerciseCard`, `SessionEntry`, `TabBar` und die Landingpage über `next/link`.

## Rahmen

- **Tabs** (Übungen, Verlauf, Profil): `AppShell` im Layout der Route-Gruppe, darin ein `div.gt-screen` pro Seite.
- **Geöffnete Screens** (Gerät, Eintragen, Einstellungen): `.gt-app` und darin `.gt-screen.gt-screen--pushed.gt-screen--page`. Kopf und Fuss gehen über die ganze Breite, der Inhalt bleibt eine Spalte von 560px.
- In `.gt-app` nie `position: fixed` verwenden. Auf älteren iPhones klebt es am Container statt am Bildschirm. Leisten sind `sticky`, Sheets liegen am `body`.

## Alte Namen, neue Namen

| Bisher | Neu | Achtung |
| --- | --- | --- |
| `accent` | `accent` | Text darauf ist `on-accent`, nicht mehr Weiss |
| `text-accent` | `text-ink` | Orange ist keine Textfarbe; Links bekommen die Unterstreichung |
| `accent-soft` | `surface` | Tönungen gibt es nicht mehr |
| `muted`, `eyebrow`, `placeholder` | `ink-2` | Beschriftungen ohne Grossbuchstaben |
| `fill`, `fill-2` | Rand in `line` oder `surface` | Keine blassen Flächen |
| `line`, `dashed` | `line` | Nur noch für Ränder mit Bedeutung; Trennlinien in Karten sind `app` |
| `pos`, `pos-bg` | `stage` | Immer mit Pfeil oder Häkchen |
| `neg`, `neg-bg` | `ink` | Immer mit Icon und Wort |
| `bar-prior`, `bar-light` | `line` | Der neueste Balken ist `accent` |
| `bar-empty` | `app` | |
| `fs-*` mit `--text-scale: 1.2` | `text`, `label`, `caption`, `micro`, `title`, `num-*` | Schon gross genug: kleinste Schrift 14px, Nebentext 15px, Fliesstext 17px |
| JetBrains Mono | `num-*` in Anybody | Ziffern sind gleich breit |

## Akzentfarbe im Profil entfällt

Mit fünf Farben im ganzen System fällt die Wahl weg: `AccentSync`, `lib/theme/accents.ts` und die Auswahl im Profil sind gelöscht. Die Spalte `accent` in `profiles` und das Feld in `Profile` bleiben, damit niemand Daten verliert.

## Komponenten

Die Quellen liegen in `components/gt/`, React ohne weitere Abhängigkeit.

| Repo | Neu |
| --- | --- |
| `exercise-card.tsx` | `ExerciseCard`, ohne Foto-Platzhalter, dafür mit Einstellungen und Gewicht |
| `icons.tsx` | `Icon` mit `icon-data.ts` |
| `session-fields.tsx` | `SetRow` in einer Liste, `PinStack` in einem `Sheet`, Datum hinter dem Kalender in der Kopfzeile |
| `segmented-control.tsx` | `SegmentedControl` |
| `fields.tsx` | `TextField`, `Stepper` |
| `charts.tsx` | `ProgressBars`, `WeekRhythm` |
| `chips.tsx` | `DeltaChip`, `StatRow`, `SessionEntry`, `LastSession` |
| `bottom-tab-bar.tsx` | `TabBar` in `AppShell` |
| `screen.tsx`, `sticky-cta.tsx` | `ScreenTop`, `ScreenHeader`, `ActionBar` |
| `states.tsx` | `EmptyState`, `Notice` |
| `photo.tsx` | `PhotoSlot` |

## Einstellungen: Schiene oder Textfeld

Im Datenmodell gibt es nur den Wert (`settings: Record<string, string>`), keine Liste möglicher Stufen. Darum entscheidet der Wert:

- eine ganze Zahl von 1 bis 8: `SettingRail` mit 1 bis 8, bei 9 oder 10 bis 10
- ein Buchstabe von A bis H: `SettingRail` mit A bis H
- alles andere («Mitte», «5, an Brust», leer): `TextField`

Umbenennen und Entfernen liegen hinter dem Stift neben dem Namen.

## Nichts geht verloren

Diese Dinge zeigt die App heute, und sie bleiben:

| Heute | Neu |
| --- | --- |
| Zielvorgabe auf dem Gerät | Zeile über dem Namen: «Beine & Rumpf, Ziel 3 × 10» |
| Varianten auf dem Gerät | `SegmentedControl` in der Kopffläche |
| Foto ersetzen und entfernen | Tippen aufs Foto öffnet ein `Sheet` mit beiden |
| «Alle Trainings» im Verlauf | eigener Abschnitt mit `SessionEntry` |
| Ziel aus dem Profil in der Liste | nur noch im Profil; der heutige Ersatztext «Kraftaufbau & Rücken stabilisieren» passt nicht zu allen |

## Fotos in besserer Qualität

`lib/photo.ts` verkleinert jedes Foto auf höchstens 720px und speichert es als Text direkt in der Tabelle `exercises`. Für 64px reicht das, für ein Bild über die ganze Breite nicht: Ein Handy braucht dafür rund 1200px.

- `MAX` auf 1600 setzen und die Datei in Supabase Storage ablegen, in `photo` steht dann nur der Pfad. Der Kommentar in `lib/photo.ts` sieht das schon vor.
- Dazu eine kleine Fassung mit 192px für Liste und Detail, damit die Liste schnell bleibt.
- Schon gespeicherte Fotos werden dadurch nicht besser. Sie müssen neu aufgenommen werden.
- Das Schwarz-Weiss macht das Stylesheet (`.gt-photo img`), das Original bleibt farbig.

## Landingpage und Wege

1. **Abgemeldete sehen auf `/` die Landingpage.** `lib/supabase/proxy.ts` zeigt dort `/willkommen`, die Adresse bleibt `/`. Angemeldete sehen ihre Übungen.
2. **«Konto erstellen» hat eine eigene Seite.** `/registrieren` und `/login` teilen sich ein Formular, das nur anders startet.
3. **Die App vom Homescreen überspringt die Landingpage.** Sie startet auf `/?app` und führt Abgemeldete direkt zum Login.
4. **Landingpage und neue App gehen zusammen online.** Die Seite zeigt Schiene, Stapel und die neue Liste. Vorher stimmt sie nicht.
