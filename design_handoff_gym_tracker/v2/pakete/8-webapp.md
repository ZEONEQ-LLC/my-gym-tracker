# Paket 8: WebApp auf dem Homescreen

Grundlage: `design/WebApp.md`. Manifest, Icons und Startadresse kommen schon mit Paket 1.

## Hinweis zum Installieren

Neu `components/layout/install-hint.tsx` mit `InstallPrompt` aus `components/gt`.

- **Wann:** auf dem Handy im Browser, sobald es mindestens eine Übung gibt. Nie beim ersten Öffnen, nie in der installierten App, nie auf dem Computer.
- **Wo:** in der Übungsliste unter dem Kopf, im Fluss. Kein Popup.
- **Android:** `beforeinstallprompt` abfangen und merken, der Knopf löst ihn aus. Kommt das Ereignis nicht, erscheint nichts.
- **iPhone:** die drei Handgriffe, ohne Knopf.
- **Schliessen** merkt sich der Browser in `localStorage` (in `try/catch`). Danach kommt der Hinweis nicht wieder.
- Im Profil bleibt unter «App auf dem Homescreen» eine Zeile, die den Hinweis wieder öffnet.

Ob die App installiert läuft, sagt `matchMedia("(display-mode: standalone)")`, auf älteren iPhones `navigator.standalone`. Als Hook mit `useSyncExternalStore` und `false` auf dem Server, damit es keine Hydration-Warnung und kein `setState` im Effekt gibt.

## Vollbild

- In `app/layout.tsx`: `appleWebApp: { capable: true, title: "Gym Tracker", statusBarStyle: "default" }`. Das Zielbild ist eine Statusleiste in Aqua mit schwarzer Schrift. Ob iOS das so zeigt, sieht man nur auf einem echten iPhone (Paket 9).
- Jeder geöffnete Screen hat eine Zurück-Taste, die auch funktioniert, wenn die App direkt dort startet: Gibt es keinen Verlauf, geht es zur Liste. `LegalScreen` macht das schon richtig, zieh das Muster nach `components/ui/screen.tsx`.
- Ein offenes `Sheet` schliesst sich mit «Zurück» auf Android, bevor der Screen wechselt: beim Öffnen einen Eintrag in den Verlauf legen, bei `popstate` schliessen. Nur auf diese Art, wenn es ohne Nebenwirkungen mit dem App Router geht. Sonst weglassen und im Bericht nennen.
- `overscroll-behavior-y: contain` am `body`.

## Nicht in diesem Paket

Kein Service Worker, kein Offline-Modus, keine Push-Nachrichten.

## Prüfen

- Im Browser mit nachgestelltem `display-mode: standalone`: kein Hinweis, Passkey zuoberst.
- Hinweis schliessen, neu laden: bleibt weg.
- Safe Areas mit nachgestellten Rändern (iPhone mit Dynamic Island, Balken unten).
