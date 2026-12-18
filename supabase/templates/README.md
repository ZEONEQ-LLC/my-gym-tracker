# E-Mail-Vorlagen (Supabase Auth)

Gestaltet nach Design v2: Kopf in Aqua mit App-Icon, Text auf Weiss, ein oranger Knopf mit schwarzer Schrift, darunter die Adresse als Text, falls der Knopf nicht erscheint. Ein dunkles Mailprogramm bekommt dunkle Flächen (Apple Mail, iOS; Gmail und Outlook bleiben hell).

Mailprogramme lesen keine CSS-Variablen und laden selten Webfonts. Deshalb stehen die Farben als feste Werte in den Dateien (dieselben wie in `app/tokens.css`), und die Schrift fällt auf die Systemschrift zurück. Ändert sich ein Token, beide Vorlagen anpassen.

Die Links zeigen auf `/auth/bestaetigen?token_hash=…&type=…` (eine Seite mit Knopf, damit Link-Scanner das Einmal-Token nicht verbrauchen). Nicht auf `{{ .ConfirmationURL }}` umstellen.

## Im Dashboard eintragen

Authentication → Emails → Templates, jeweils den ganzen Dateiinhalt in «Message body» einfügen:

| Vorlage | Datei | Betreff |
| --- | --- | --- |
| Confirm signup | `confirmation.html` | Bestätige deine E-Mail für Gym Tracker |
| Reset password | `recovery.html` | Neues Passwort für Gym Tracker |

Das Icon kommt von `{{ .SiteURL }}/icons/icon-192.png`; die Site URL muss also die Hauptadresse der App sein (Authentication → URL Configuration).

`supabase/config.jsonc` verweist nicht auf diese Dateien: Der lokale Stack (CI, `supabase start`) braucht keine Mails, massgebend ist der Eintrag im Dashboard.
