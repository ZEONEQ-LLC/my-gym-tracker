# Lizenz-Inventar Gym Tracker

Stand 20.12.2026, Commit `349c525`. Reine Bestandsaufnahme für die spätere Anbindung an den Lizenzdienst der ZEONEQ. Abfragen sind Vorschläge und wurden nicht ausgeführt; `$1` ist die ID des Kontos.

## 1. Stelle

Eine Lizenz gilt für ein **Nutzerkonto**. Mandanten, Firmen oder Teams gibt es nicht.

- **Spalte:** `auth.users.id`, Typ `uuid`. Dieselbe ID steht als `user_id uuid` in `profiles` (Primärschlüssel), `exercises` und `history_entries`.
- **Unveränderlich:** Ja, kein Weg in der App ändert sie. Wer sein Konto löscht und sich neu registriert, erhält aber eine neue ID.
- **Sichtbar für den Betreiber:** Nur im Supabase-Dashboard (Authentication → Users). Die App zeigt sie nirgends, eine Betreiberansicht fehlt.

## 2. Module

| Schlüssel | Was der Kunde versteht | Einzeln verkaufbar? |
|---|---|---|
| `uebungen` | Geräte mit Einstellungen, Kategorien, Archiv | Nein, Grundfunktion |
| `trainings` | Sätze, Wiederholungen und Gewichte eintragen | Nein, Grundfunktion |
| `varianten` | Mehrere Varianten pro Gerät | Möglich |
| `geraete_fotos` | Eigenes Foto pro Gerät | Möglich, verursacht auch Speicherkosten |
| `verlauf` | Fortschritt, Trainingstage und Wochen | Am ehesten |

## 3. Mengen

| Menge | Was genau zählt | Abfrage |
|---|---|---|
| `aktive_uebungen` (Empfehlung) | Jede nicht archivierte Übung des Kontos, Varianten zählen nicht separat. | `select count(*) from public.exercises where user_id = $1 and archived_at is null;` |
| `fotos` | Jede Übung mit Foto, auch archivierte. | `select count(*) from public.exercises where user_id = $1 and photo is not null;` |
| `trainings` | Jeder gespeicherte Eintrag zu einer Übung; ein Gym-Besuch ergibt meist mehrere. | `select count(*) from public.history_entries where user_id = $1;` |

Eine Grenze für aktive Übungen müsste auch beim Zurückholen aus dem Archiv und beim Abspalten einer Variante greifen. Trainings eignen sich schlecht als Grenze, weil sie das Eintragen bestrafen. Logins sind keine Menge: Ein Konto ist eine Person.

## 4. Schreibwege

**Der Browser spricht direkt mit Supabase.** Eine Sperre nur in der Oberfläche oder im Next.js-Server liesse sich umgehen; durchsetzen kann sie nur die Datenbank.

| Weg | Was geschrieben wird |
|---|---|
| Angemeldeter Nutzer, durch RLS auf eigene Zeilen begrenzt | `exercises`, `history_entries`, `profiles`: anlegen, ändern, löschen (`lib/data/supabase-repository.ts:185-361`). Passwort und Passkeys über Supabase Auth (`app/passwort-neu/new-password-form.tsx:49`, `lib/supabase/passkeys.ts`). |
| Ohne Anmeldung (anon) | Keine Policy auf den drei Tabellen. Über Supabase Auth: Registrierung (`components/auth/login-form.tsx:245`), Bestätigungsmail und Passwort-Reset anfordern (`:186`, `:213`). Einlösen des Mail-Links über den Server (`app/auth/confirm/route.ts`). |
| Server-Schlüssel oder Job | Keiner. Der tägliche Job liest nur, mit dem öffentlichen Schlüssel. |
| `security definer` | `handle_new_user()` legt bei der Registrierung das Profil an (`…000000_baseline.sql:45`). `delete_own_account()` löscht das eigene Konto samt Daten (`…180000_delete_own_account.sql:17`). |
| Upload | Kein Supabase Storage im Code. Fotos verkleinert der Browser und speichert sie als Text in `exercises.photo` (`lib/photo.ts`). |

## 5. Nie sperren

- Anmelden, Abmelden, Passwort zurücksetzen, Passkeys verwalten.
- Alle eigenen Daten lesen, berichtigen und löschen, auch Archiv und Verlauf.
- Konto löschen (Profil → «Konto löschen», `lib/supabase/account.ts`).
- Impressum und Datenschutz.
- Datenexport: **gibt es noch nicht.** Die Datenschutzerklärung verspricht die Herausgabe «in einem gängigen Format», heute nur auf Anfrage per E-Mail (`app/datenschutz/page.tsx:121`).

Notfalldaten und eine Offline-Kopie gibt es nicht; ohne Netz lädt die App keine Daten.

## 6. Vorhandenes

Pläne, Preise, Pakete, Abos, Rechnungen und Sperren: **nichts**, weder im Code noch in den Migrationen. AGB fehlen ebenfalls. Live ist nur die Aussage «Kostenlos» an drei Stellen:

- `app/willkommen/page.tsx:11` (Seitenbeschreibung)
- `components/gt/landing.tsx:89` (Landingpage)
- `components/auth/login-form.tsx:32` (Registrierung)

Die Registrierung ist offen. Wie viele fremde Konten es gibt, ist nur im Dashboard sichtbar.

## 7. Technik

- **Versionen:** Next.js 16.5.3; Node 26 (`engines`, CI), lokaler Container noch 24.14.1; `supabase-js` 2.120.1, `@supabase/ssr` 0.12.7; Supabase Auth 2.200.0 (am gehosteten Projekt abgefragt). Postgres: 17 in der Testkonfiguration, gehostete Version nicht geprüft.
- **Tägliche Jobs:** Einer, Vercel Cron um 06:00 UTC auf `/api/keepalive` (`vercel.json`). Er hält das Supabase-Projekt wach.
- **Umgebungen:** Drei (lokal, Vorschau, Produktion), **alle mit derselben Datenbank**. Die Vorschau nutzt dieselbe Vercel-Variable wie die Produktion. Nur die Datenbanktests in der CI laufen auf einem eigenen, flüchtigen Postgres.
- **Freigegebene Schemas:** `public` und `graphql_public` (am gehosteten Projekt abgefragt).

## 8. Offene Fragen und Risiken

| # | Frage oder Risiko | Empfehlung |
|---|---|---|
| 1 | Kauft die einzelne Person oder ein Fitnesscenter für seine Mitglieder? | Mit dem Nutzerkonto beginnen. Für Center bräuchte es zuerst einen Mandanten im Datenmodell. |
| 2 | Wo liegt das Lizenzdokument? Nutzer dürfen ihr ganzes Profil selbst schreiben, `profiles` scheidet also aus. | Eigene Tabelle, für Nutzer nur lesbar. Der Server prüft die Signatur und schreibt; das wäre der erste Weg mit Server-Schlüssel. RLS oder Trigger setzen durch. |
| 3 | Vorschau und lokale Entwicklung schreiben in die Produktionsdaten, auch «Entwicklung» im Profil. | Vor der Anbindung ein eigenes Testprojekt; die Vorschau darf nie echte Lizenzen ändern. |
| 4 | Der Datenexport fehlt. | Vor der ersten Sperre bauen, als Download im Profil. |
| 5 | Die App lädt Trainings ohne Seitenaufteilung. Supabase liefert standardmässig höchstens 1000 Zeilen; der Wert am gehosteten Projekt ist nicht geprüft. Darüber fehlten Trainings ohne Meldung. | Seitenweise laden, unabhängig von der Lizenz und vor dem Export. Mengen immer in der Datenbank zählen. |
| 6 | Was passiert, wenn der Lizenzdienst ausfällt oder ein Dokument abläuft? | Das letzte gültige Dokument mit Frist weiter gelten lassen, danach nur lesen statt aussperren. |
| 7 | Kontolöschung wirkt sofort, der Lizenzdienst erfährt nichts davon. | Löschung dem Dienst melden, aber nie davon abhängig machen. Rechnungen bleiben dort. |
| 8 | Bestehende Konten haben sich unter «Kostenlos» registriert. | Entscheiden, was für sie gratis bleibt; Texte vor dem ersten Preis anpassen, AGB ergänzen. |
| 9 | Der Lizenzdienst ist ein neuer Datenfluss. | Nur die Konto-ID übermitteln, wo möglich; Datenschutzerklärung vorher nachführen. |
| 10 | Das Repository ist öffentlich, dieses Inventar also auch. | Vor der Anbindung auf privat stellen. |
