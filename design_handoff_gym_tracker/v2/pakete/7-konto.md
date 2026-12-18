# Paket 7: Login, Konto, Passwort, Rechtliches

Bild 07. Nur die Oberfläche wechselt. Abläufe, Texte der Auth-Fehler und Adressen bleiben. `reviewer-sicherheit` ist Pflicht.

## `components/auth/login-form.tsx`

- Rahmen: `.gt-app` mit `.gt-screen.gt-screen--auth.gt-screen--page` und `data-theme="light"`. Oben `AppIcon size={72}`, im Browser als Link nach `/`, dort liegt die Landingpage.
- `h1.screen-title`, darunter `text`. Auf «Konto erstellen»: «Damit du deine Einstellungen und Trainings auf Handy und Computer hast.» und «Kostenlos.»
- `TextField` mit richtigem `type`, `autoComplete` und `inputMode` wie heute. Die Mindestlänge steht als `hint` am Feld, nicht nur als Platzhalter.
- Ein oranger Knopf (`block size="lg"`, `busy`). Er bleibt auch bei leeren Feldern aktiv und zeigt dann den Fehler am Feld. Ein grauer Knopf erklärt nicht, was fehlt.
- Wechsel zwischen den Modi als `ghost`: «Ich habe schon ein Konto», «Konto erstellen». Beim Wechsel die Adresse mit `window.history.replaceState` nachziehen (`/login`, `/registrieren`). Nicht mit dem Router, sonst lädt das Formular neu und die E-Mail ist weg.
- Fehler und Hinweise als `Notice`, «Bestätigungs-E-Mail erneut senden» als deren Aktion.
- **Passkey:** In der installierten App steht «Mit Passkey anmelden» zuoberst, vor dem Formular. Der erste Start vom Homescreen landet beim Login, weil iPhones Browser und App trennen. Im Browser bleibt er unter dem Formular. Erkennung siehe Paket 8.

## Weitere Seiten

- `/passwort-neu` und `/auth/bestaetigen` im gleichen Rahmen. Nach dem Erfolg ein Satz mehr: «Hast du die App auf dem Homescreen, kannst du sie jetzt dort öffnen.» Links aus E-Mails gehen nämlich im Browser auf.
- `/impressum` und `/datenschutz`: Titel `title`, Text `text`, Links unterstrichen in `ink`. Keine Änderung am Inhalt. Der Satz zur Farbe im Profil bleibt, solange die Spalte Werte enthält.

## Prüfen

- Registrieren, anmelden, falsches Passwort, Passwort vergessen, Link öffnen, neues Passwort.
- Passwort-Manager füllen die Felder, die Vorschläge für Passkeys erscheinen im E-Mail-Feld.
- Fehler werden vorgelesen (`role="alert"`), der Fokus springt zum ersten Feld mit Fehler.
- Ohne JavaScript-Fehler im Privatmodus und bei gesperrtem Speicher.
