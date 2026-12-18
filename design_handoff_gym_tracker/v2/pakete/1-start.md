# Paket 1: Start

Vier Patches, gebaut gegen `c4eef25`. Lint, Typecheck und Build laufen nach Patch 2, 3 und 4 je einzeln durch.

| Patch | Inhalt | PR |
| --- | --- | --- |
| `1-vorbereitung` | Alter Prototyp nach `v1/`, Verweise in `CLAUDE.md` und `README.md` | A |
| `2-fundament` | `app/tokens.css`, `app/fonts/`, `components/gt/`, Theme nach Gerät, Akzentwahl weg, neue App-Icons, Konventionen in `CLAUDE.md`, `reviewer-code` und `architekt` | A |
| `3-landingpage-und-wege` | `/willkommen`, `/registrieren`, Proxy, Manifest, `reviewer-sicherheit` | B |
| `4-rahmen-und-uebungen` | `AppShell`, `Screen`, `ScreenHeader`, `StickyCta`, Zustände, Übungsliste auf den neuen Komponenten | C |

## Vorgehen

```bash
git fetch origin && git switch -c design-v2 origin/main
git add design_handoff_gym_tracker/v2 && git commit -m "Design v2: handoff" && git push -u origin design-v2

git switch -c design-v2-fundament
git apply --index --3way design_handoff_gym_tracker/v2/start/1-vorbereitung.patch
git apply --index --3way design_handoff_gym_tracker/v2/start/2-fundament.patch
npm run lint && npm run typecheck && npm run build
```

Dann committen, PR A nach `design-v2`, mergen. Von dort je ein Branch für B und C mit dem nächsten Patch.

- Ist `main` weiter als `c4eef25`, löst `--3way` das meiste selbst. Bei einem Konflikt gilt: Logik von `main`, Aussehen aus dem Patch.
- **PR B ändert den Proxy**, also `reviewer-sicherheit`. Zu prüfen: Abgemeldet sind nur `/`, `/willkommen`, `/login`, `/registrieren`, `/impressum`, `/datenschutz`, `/auth/confirm` und `/auth/bestaetigen` erreichbar, dazu `/api/keepalive` mit eigenem Schlüssel. Alles andere führt zu `/login`. Beim Rewrite gehen keine Cookies verloren.
- Die Schriften liegen im Repo (Lizenz OFL, Text daneben). `next/font/google` braucht es nicht mehr.

## Danach sieht die App so aus

Übungsliste, Rahmen und Landingpage sind fertig. Alle anderen Screens laufen mit den alten Bausteinen auf den neuen Farben. Das ist ein Zwischenstand mit bekannten Fehlern: In der Nacht sind die Werte auf dem Gerät unsichtbar, in alten Knöpfen und Diagrammen stehen noch feste Farben. Die Pakete 2 bis 7 räumen das weg. Flick es nicht einzeln.

## Prüfen

- `/` angemeldet gleicht Bild 01, bei 1280px steht die Leiste links.
- Die Karte zeigt die Einstellungen und das letzte Gewicht der Variante, die der Plus-Knopf öffnet.
- `/` abgemeldet gleicht den Bildern 09 und 10. Man kann am Pin ziehen, auch mit den Pfeiltasten.
- Mit reduzierter Bewegung im System steht auf der Landingpage alles sofort am Ziel.
