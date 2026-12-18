# Paket 9: Aufräumen und Abnahme

## Altes entfernen

1. In `app/globals.css` den Block «ÜBERGANG», `--text-scale`, das Utility `fs-*`, `animate-in`, `animate-sheet` und deren Keyframes.
2. Alte Bausteine ohne Verwendung: `components/ui/{charts,chips,fields,icons,primitives,segmented-control}.tsx`, `PhotoThumb` und `PhotoUpload`, ungenutzte Felder in den View-Models.
3. `design_handoff_gym_tracker/v2/start/` und, falls noch da, die ZIP.
4. `CLAUDE.md`: den Satz zu `fs-*` streichen, die Zeile «Being rebuilt …» anpassen. `README.md`: Screens und Projektstruktur.

Danach darf das nichts mehr finden, ausser den Farben in `app/layout.tsx` und `app/manifest.ts`:

```bash
grep -rnE 'fs-[0-9]|text-white|text-accent|accent-soft|bg-fill|text-muted|text-eyebrow|border-dashed|font-mono' app components --include='*.tsx' | grep -v components/gt/
grep -rnE '#[0-9a-fA-F]{3,8}\b' app components --include='*.tsx' --include='*.ts' | grep -v components/gt/
grep -rnE '🔥|toUpperCase\(\)\}' app components --include='*.tsx'
```

## Abnahme auf der Preview

Zu jedem Punkt das Ergebnis notieren.

- [ ] Alle Screens in Tag und Nacht neben die Bilder gelegt
- [ ] Breiten 320, 360, 390, 430, 600, 720, 768, 1024, 1080, 1280, 1440, 1920: kein seitliches Scrollen
- [ ] axe auf jedem Screen ohne Fehler, in beiden Themes
- [ ] Alles mit der Tastatur: Liste, Schiene, Stapel, Sheet (Fokus bleibt drin und kehrt zurück)
- [ ] Textgrösse im Browser auf 200 Prozent, reduzierte Bewegung, erhöhter Kontrast
- [ ] Ganzer Weg mit dem Testkonto: Konto, Übung, Varianten, Training, Bearbeiten, Löschen, Archiv, Profil, Abmelden
- [ ] Offline speichern: Meldung, Eingaben bleiben
- [ ] Landingpage: Pin ziehen, Scroll-Szene, Schiene, Fragen. Lighthouse (Handy) lokal gegen den Produktions-Build, weil die Preview geschützt ist: Ziel Leistung 90, Barrierefreiheit 100
- [ ] Konsole auf jedem Screen sauber
- [ ] Bestehende Konten: Einstellungen, Trainings und Fotos sind unverändert da
- [ ] Nur fünf Farben plus Schwarz und Weiss, ein oranger Knopf pro Screen

## PR nach `main`

Als Draft öffnen, Titel «Design v2 (nicht mergen ohne OK von A-Lee)», mit Preview, ausgefüllter Liste und den Punkten «Vor dem Livegang» aus dem MASTER. Dann warten.

## Nach dem Livegang

Auf echten Geräten, zum Teil nur durch A-Lee:

- [ ] iPhone, Safari: installieren, Icon und Name stimmen, Start führt zum Login, Passkey geht, Ränder oben und unten stimmen
- [ ] Android, Chrome: Hinweis mit Knopf, Installation, Splash in Aqua, Zurück-Taste
- [ ] Tab-Leiste und Sheets sitzen auf beiden am richtigen Ort, auch mit offener Tastatur
- [ ] Wer die alte Version auf dem Homescreen hat, sieht das neue Icon erst nach dem Entfernen und Neuinstallieren. Das ist normal.
