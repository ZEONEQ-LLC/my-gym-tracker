# WebApp auf dem Homescreen

Nach dem Sign-up lebt Gym Tracker auf dem Homescreen. Im Vollbild gibt es keine Adresszeile und keine Zurück-Taste vom Browser. Darauf ist das System ausgelegt.

## Manifest

```ts
display: "standalone",            // bisher "browser"
id: "/",
start_url: "/?app",               // überspringt die Landingpage, siehe «Umsetzung»
background_color: "#85ced1",      // stage: Splash, gleich wie das Icon
theme_color: "#85ced1",           // stage: die Kopffläche reicht bis unter die Statusleiste
icons: [icon-192.png, icon-512.png, icon-maskable-512.png]
```

Die Icons liegen unter Assets, Gruppe «App-Icon». `apple-icon.png` gehört nach `app/`.

```ts
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,                // maximumScale weglassen, damit man zoomen kann
  viewportFit: "cover",
  themeColor: "#85ced1",          // in Tag und Nacht gleich
};
```

## Weg auf den Homescreen

1. Konto erstellen und E-Mail bestätigen, noch im Browser.
2. Erste Übung anlegen.
3. `InstallPrompt` zeigen: auf Android mit Knopf, auf iOS mit den drei Handgriffen.
4. App vom Homescreen starten.

**Auf dem iPhone ist die App vom Browser getrennt.** Safari und die App auf dem Homescreen teilen weder Cookies noch Speicher. Der erste Start führt darum zum Login. Das steht im `InstallPrompt`, und auf dem Login-Screen gehört der Passkey zuoberst. Links aus E-Mails öffnen im Browser, nicht in der App. Die Seiten nach dem Bestätigen und nach «Passwort vergessen» sagen deshalb, dass man jetzt die App öffnen kann.

Seit iOS 26 öffnet jede Seite vom Homescreen von selbst als WebApp. Das Manifest braucht es weiterhin für Name, Icon, ältere Geräte und Android.

## Ränder

| Stelle | Regel |
| --- | --- |
| Oben | `ScreenHeader` und `ScreenTop` rechnen `env(safe-area-inset-top)` dazu |
| Unten | `TabBar` schwebt 14px über `env(safe-area-inset-bottom)`, `ActionBar` hat 20px dazu |
| Höhe | `100dvh`, nie `100vh` |
| Scrollen | `overscroll-behavior-y: contain` auf dem Hauptbereich |
| Tastatur | `ActionBar` klebt im Scroll-Bereich, nicht am Fenster |

## Zurück

- Jeder geöffnete Screen hat oben links eine Taste. Ohne Browser ist sie auf dem iPhone der einzige sichtbare Weg zurück.
- Jeder Screen hat eine eigene Route, damit die Wischgeste und die Zurück-Taste von Android stimmen.
- Ein `Sheet` schliesst sich mit «Zurück» von Android, bevor der Screen wechselt.

## Schlechter Empfang

Beim Sichern bleibt die Eingabe stehen, bis der Server bestätigt. Schlägt es fehl, zeigt `Notice` den Grund und «Nochmals versuchen».
