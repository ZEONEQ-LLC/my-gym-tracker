# Gym Tracker

Mobile Web-App zum Tracken von Gym-Workouts: Übungen mit Maschinen-Einstellungen verwalten, Trainings (Datum, Sätze, Reps, Gewicht) protokollieren und Fortschritt + Konsequenz im Verlauf sehen. Jeder Nutzer hat ein eigenes Konto und sieht nur seine eigenen Daten. UI ist deutsch, optimiert fürs Smartphone.

Das Design liegt in `design_handoff_gym_tracker/` (**nur Referenz, nicht Teil der App** — vom Build und Lint ausgeschlossen): `v2/` ist der aktuelle Stand, `v1/` der ursprüngliche Prototyp mit dem Datenmodell.

## Stack

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript 6**
- **Tailwind CSS v4** (CSS-first, Tokens in `app/tokens.css`)
- **TanStack Query v5** als Datenschicht über einem austauschbaren Repository
- **Supabase** — Auth (E-Mail + Passwort) und Postgres mit Row-Level-Security
- **Vercel** — mit dem GitHub-Repo verknüpft (Preview pro PR, Production von `main`)

## Befehle

```bash
npm install        # Abhängigkeiten
npm run dev        # Dev-Server (http://localhost:3000)
npm run build      # Production-Build
npm start          # Production-Server (nach build)
npm run lint       # ESLint (Flat-Config in eslint.config.mjs)
npm run typecheck  # tsc --noEmit
npm run icons      # App-Icons neu erzeugen (scripts/generate-icons.mjs)
```

`build`, `lint` und `typecheck` laufen sauber durch. Der komplette Nutzer-Flow wurde zuletzt im November 2026 nach dem Abhängigkeits-Update im Browser gegen Supabase verifiziert (Login, Route-Schutz, Übung mit Varianten anlegen, Einstellungen bearbeiten, Training eintragen inkl. Varianten-Wechsel, Persistenz, Akzent, Logout); das nachträgliche Bearbeiten und Löschen von Trainings ebenfalls im November 2026.

## Einrichtung

1. **`.env.local`** anlegen (ist gitignored):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key, sb_publishable_…>
   # Alternativ (alt, wird abgelöst): NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   CRON_SECRET=<zufälliger String, z. B. openssl rand -hex 32>
   ```
   `CRON_SECRET` braucht nur der Keep-alive (siehe Deployment); er muss in Vercel für **Production** mit demselben Wert gesetzt sein.
2. **Schema** einmalig im Supabase SQL-Editor ausführen: die Dateien in `supabase/migrations/` der Reihe nach (Tabellen, RLS-Policies, Trigger für das Profil bei Registrierung). Die Skripte sind idempotent und dürfen wiederholt laufen.
3. **Supabase Auth:** „Confirm email" ist ausgeschaltet → eine Registrierung meldet direkt an.

## Container

Entwickelt wird in einem Docker-Container unter OrbStack. `docker/Dockerfile` und `docker-compose.yml` beschreiben ihn reproduzierbar: Node 26 (gleich wie `engines` und die CI), gh, Vercel CLI, psql, die Systembibliotheken für Playwright und Claude Code. Der Container heisst `my-gym-tracker-box`. `/root` liegt im Volume `my-gym-tracker-home`, damit Logins und das Memory von Claude Code einen Neubau überstehen.

**Umzug aus dem bisherigen Container** (einmalig, auf dem Mac im Projektordner; `ALT` ist der Name des bisherigen Containers, siehe `docker ps`):

1. Ports prüfen: `docker inspect -f '{{.Name}} {{.HostConfig.PortBindings}}' $(docker ps -aq) | grep -E "3200|3201" || echo frei`. Sind sie belegt, in `docker-compose.yml` andere wählen.
2. Logins und Memory sichern: `docker cp ALT:/root/.claude ./.umzug-claude && docker cp ALT:/root/.config/gh ./.umzug-gh && docker cp ALT:/root/.gitconfig ./.umzug-gitconfig`
3. Neuen Container bauen und starten: `docker compose up -d --build`
4. Zurückspielen: `docker cp ./.umzug-claude/. my-gym-tracker-box:/root/.claude && docker exec my-gym-tracker-box mkdir -p /root/.config && docker cp ./.umzug-gh my-gym-tracker-box:/root/.config/gh && docker cp ./.umzug-gitconfig my-gym-tracker-box:/root/.gitconfig`
5. Prüfen: `docker compose exec my-gym-tracker-box bash`, dann `node -v` (v26), `gh auth status`, `claude`. Danach die Sicherungen `./.umzug-*` löschen (sie enthalten Tokens) und den alten Container stoppen.

Die App ist danach unter `http://localhost:3200` erreichbar (Dev-Server mit `npm run dev -- -H 0.0.0.0`).

## Lokal testen

- **OrbStack:** Server mit `npm run dev -- -H 0.0.0.0` starten, dann im Host-Browser `http://my-gym-tracker.orb.local:3000` (oder via Port-Forwarding `http://localhost:3000`).
- Daten liegen **in Supabase, pro Konto** — nicht mehr im Browser. „Beispieldaten laden" / „Alle Übungen löschen" (Profil → Entwicklung) wirken auf das eigene Konto.
- **Browser-Verifikation:** Playwright ist als devDependency installiert. Browser einmalig laden mit `npx playwright install chromium` (System-Libs: `npx playwright install-deps chromium`), dann ein eigenes Treiber-Script gegen den laufenden Server fahren. Es gibt bewusst **keinen** Test-Runner und keine CI-Suite — verifiziert wird durch Bedienen der laufenden App.

## Screens

Tab-Shell (`Übungen` / `Verlauf` / `Profil`) plus gepushte Sub-Screens:

| Route | Screen |
|---|---|
| `/willkommen` | Landingpage, abgemeldet auch unter `/` |
| `/login`, `/registrieren` | Anmelden und Konto erstellen (gleiches Formular) |
| `/passwort-neu` | Neues Passwort nach dem Link aus der E-Mail |
| `/auth/bestaetigen` | Knopf, der einen Link aus der E-Mail einlöst (Bestätigung, neues Passwort) |
| `/impressum`, `/datenschutz` | Rechtliches |
| `/` | Übungsliste nach Körperregion (7 Kategorien), Quick-Log, heute erledigt, Hinweis zum Homescreen; ab 1080px mit der ersten Übung daneben |
| `/verlauf` | Verlauf: grösster Zuwachs, Fortschritt pro Übung und Variante, Trainingstage pro Woche, Anzahl Trainings, alle Trainings |
| `/profil` | Avatar, Name/Ziel/Aufwärmen, Passkeys, App auf dem Homescreen, Abmelden, Konto löschen, Dev-Tools (Seed/Reset) |
| `/archiv` | Archivierte Übungen mit «Zurückholen» |
| `/uebung/neu` | Neue Übung anlegen |
| `/uebung/[id]` | Gerät: Einstellungen ablesen, Varianten, letzte Trainings |
| `/uebung/[id]/eintragen` | Training eintragen (Sätze, Gewicht am Stapel) |
| `/uebung/[id]/einstellungen` | Einstellungen, Ziel, Kategorie, Foto, Archivieren |
| `/uebung/[id]/varianten` | Varianten umbenennen, hinzufügen, entfernen, zur eigenen Übung machen |
| `/uebung/[id]/training/[entryId]` | Trainingsdetail: Sätze, Kennzahlen, Notiz, Löschen (mit Bestätigung) |
| `/uebung/[id]/training/[entryId]/bearbeiten` | Ein eingetragenes Training nachträglich ändern (Datum, Variante, Sätze, Notiz) |

Trainings im Verlauf einer Übung und unter „Alle Trainings" (Tab Verlauf) sind antippbar und führen zum Trainingsdetail.

**Gestaltung:** Farben, Schriften und Abstände stehen als Tokens in `app/tokens.css`, die Komponenten in `components/gt/`. Fünf Farben plus Schwarz und Weiss, helles und dunkles Theme nach Einstellung des Geräts. Die kleinste Schrift ist 14px. Die App läuft auch installiert vom Homescreen (Vollbild, eigene Zurück-Taste, Safe Areas).

## Datenhaltung

Der gesamte Zustand eines Nutzers (`GymData = { exercises, profile }`) wird über ein async **Repository-Interface** gelesen und geschrieben (`lib/data/repository.ts`). Die React-Schicht (`lib/data/hooks.ts`) spricht ausschließlich das Interface über TanStack Query an.

- **`SupabaseRepository`** (aktiv) — Tabellen `profiles`, `exercises`, `history_entries`; Mapping snake_case ↔ camelCase, `category` ↔ `group`, `jsonb` für `settings`/`sets`. Gelöschte Übungen nehmen ihre History per Foreign-Key-Cascade mit.
- **`LocalStorageRepository`** — bleibt als Referenz-Implementierung im Code, ist aber nicht mehr verdrahtet.
- Die Factory `lib/data/index.ts` ist der einzige Ort, der das Backend auswählt.

## Auth & Zugriffsschutz

- **`proxy.ts`** (Next 16, früher `middleware.ts`) erneuert bei jedem Request die Session und schützt die Routen: nicht angemeldet auf `/` → Landingpage (Rewrite auf `/willkommen`), auf allen anderen Routen → `/login`; angemeldet auf `/login` oder `/registrieren` → `/`. Die installierte App startet auf `/?app` und überspringt die Landingpage.
- **Row-Level-Security:** Jede Tabelle hat `user_id` → `auth.users`; Policies erlauben select/insert/update/delete nur bei `auth.uid() = user_id`.
- **Profil-Trigger:** `handle_new_user` legt bei jeder Registrierung automatisch ein Profil an (`security definer`, `search_path = ''`).

## Deployment

- Vercel baut jeden PR als **Preview** und `main` als **Production**.
- Die `NEXT_PUBLIC_SUPABASE_*`-Variablen (URL und Publishable bzw. Anon Key) müssen in Vercel für **Preview und Production** gesetzt sein — fehlen sie, scheitert der Proxy mit `MIDDLEWARE_INVOCATION_FAILED` (500 auf allen Routen).
- Workflow: Feature-Branch → PR → Squash-Merge auf `main`. GitHub löscht gemergte Branches automatisch.
- **Supabase Keep-alive:** Das Gratis-Paket pausiert ein Projekt nach 7 Tagen ohne Aktivität. Ein **Vercel Cron Job** (`vercel.json`, täglich 06:00 UTC) ruft `/api/keepalive` auf, das eine einzige billige Abfrage an Postgres schickt. Der Endpunkt antwortet nur mit gültigem `Authorization: Bearer <CRON_SECRET>` (Vercel sendet den Header automatisch, sobald `CRON_SECRET` gesetzt ist) und ist vom Proxy-Gating ausgenommen. Crons laufen nur auf dem Production-Deployment; manuell auslösen lässt sich der Job in Vercel unter Settings → Cron Jobs.

## App-Icon

Hantel (wie im „Übungen"-Tab) auf Aqua. Alle Varianten entstehen aus **einer** SVG-Quelle in `scripts/generate-icons.mjs` — Änderungen dort machen und `npm run icons` ausführen, die Dateien nie von Hand bearbeiten:

- `app/icon.svg` + `app/favicon.ico` — Browser-Tab (fettere Variante, lesbar bei 16 px)
- `app/apple-icon.png` — iPhone-Homescreen (randlos, iOS rundet selbst)
- `public/icons/*` + `app/manifest.ts` — Android-Homescreen (inkl. „maskable"-Variante)

Solange ein Deployment hinter Vercel Authentication liegt, kann Android das Manifest nicht laden (Browser holen es ohne Cookies) und fällt auf das iOS-Icon zurück; Tab-Icon und iPhone sind nicht betroffen.

## Start-Daten

Ein neues Konto startet **leer** (Empty-States sind Teil des Designs). Zum Testen lädt der Profil-Screen unter „Entwicklung" die 8 Beispiel-Übungen (`lib/domain/seed.ts`) bzw. löscht alle Übungen.

## Projektstruktur

```
app/                  App-Router-Routen (Tab-Shell als (shell)-Group, /login, /uebung/…)
components/gt/        Design-System (Komponenten und gt.css)
components/ui/        Rahmen für gepushte Screens (Screen, useBack), Lade- und Fehlerzustand, StickyCta
components/exercise/  Übungen: Liste, Gerät, SessionFields, Einstellungs- und Kategoriefelder, Foto, Archivieren
components/auth/      Login-Formular und AuthScreen
components/layout/    useStandalone und Hinweis zum Homescreen
components/profile/   Profilfelder, Avatar, Passkeys, Konto löschen, Dev-Tools
components/legal/     Rahmen und Bausteine für Impressum und Datenschutz
lib/domain/           Reine Logik: types, selectors (View-Models), drafts, date, migrate, seed
lib/data/             Repository-Interface, Supabase- + localStorage-Impl, Factory, Query-Provider, Hooks
lib/supabase/         Browser-/Server-Client, Session-Refresh + Gating, AuthProvider
proxy.ts              Next-16-Proxy (Session + Route-Schutz)
scripts/              generate-icons.mjs (App-Icons aus einer SVG-Quelle)
public/icons/         Manifest-Icons (generiert)
supabase/migrations/  Datenbank-Schema inkl. RLS und Trigger (eine Datei pro Änderung)
supabase/tests/       pgTAP-Tests für RLS (laufen in GitHub Actions)
```

## Bewusste Versionsgrenzen

Stand November 2026 — nicht blind hochziehen:

- **TypeScript 6, nicht 7:** `typescript-eslint` unterstützt TS 7 noch nicht (der Linter stürzt ab). Build und Typecheck würden mit TS 7 laufen.
- **ESLint 9, nicht 10:** Die von `eslint-config-next` mitgebrachten Plugins (`react`, `import`, `jsx-a11y`) unterstützen ESLint 10 noch nicht.
- **`npm audit`:** Produktions-Abhängigkeiten sind sauber. Die verbleibenden *moderate*-Meldungen betreffen nur Dev-Tooling (`typescript-eslint` → `minimatch@10`); dafür gibt es noch keinen Upstream-Fix.
