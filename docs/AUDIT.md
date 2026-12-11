# Audit: my-gym-tracker

Stand: 10.12.2026, mit Entscheiden von A-Lee vom selben Tag. Massstab ist der Skill «projekt-umgebung-aufsetzen», Abschnitt «Audit bestehender Projekte». Als Soll dienen seine Schritte 0–8, die vier Regeln ab Tag 1 und die Checkliste «Härtung am Stichtag».

Geprüft wurde nur lesend:
- Code, Git-Historie und GitHub-API.
- Die Umgebung im Container.
- Vercel über die Verbindung im Chat: Projekt, letztes Production-Deployment und die Namen der Variablen, ohne Werte.

Supabase war nicht einsehbar. Der Connector zeigt auf eine andere Organisation, und SQL gegen die Produktion führt nur A-Lee aus. Die offenen Punkte zu Supabase stehen unten als Fragen.

Kürzel bei «Wer»: **A** = A-Lee, Dashboard oder Konto; **CC** = Claude Code, PR im Repository.

## Stichtag: teilweise vorbei

| Kriterium | Stand | Beleg |
|---|---|---|
| Erste echte Rechnung | **Nein.** Es gibt weder Zahlungslogik noch Pläne. | `package.json`, kein Code für Zahlungen |
| Erster echter Kunde | **Nein.** Es gibt keine zahlenden Nutzer. | Annahme; die Anzahl Konten ist unbekannt (Frage 1) |
| Erste echte Personendaten | **Ja.** Der Betreiber nutzt die Produktion seit Juni 2026 mit eigener E-Mail und echten Trainingsdaten. Die Registrierung ist offen, Fremde können also jederzeit Konten anlegen. | `app/login/page.tsx` (`signUp`), `CLAUDE.md` (E-Mail-Bestätigung aus) |

**Einstufung:** Nach der Definition im Skill ist der Stichtag vorbei, weil echte Personendaten vorliegen. Bisher sind es nur die eigenen, der Schutzbedarf ist also tief. A-Lee hat entschieden, die Registrierung offen zu lassen, weil die App für andere zugänglich werden soll. Damit wird der Stichtag hart, sobald sich die erste fremde Person registriert. Bis dahin müssen die Befunde 1 und 13 erledigt sein, also Bestätigung der E-Mail, eigener Mailversand, Datenschutz und Impressum.

Vor den ersten fremden Nutzern gilt zudem die volle «Härtung am Stichtag»: Produktionsprojekt aus den Migrationen, Backups, zweiter Faktor, Region und keine Testdaten in der Produktion.

## Befunde (sortiert nach Risiko)

Die Nummern bleiben stabil, weil PRs darauf verweisen. Befund 13 steht deshalb nach dem Entscheid zu Befund 1 weiter oben.

| # | Bereich | Ist | Soll | Risiko | Aufwand | Wer |
|---|---|---|---|---|---|---|
| 1 | Supabase Auth | Jede Person kann sich registrieren. Die E-Mail-Bestätigung ist aus, beliebige Adressen werden also ungeprüft angenommen. `app/login/page.tsx`, `CLAUDE.md`. **Entscheid A-Lee (10.12.2026): Die Registrierung bleibt offen, die App soll für andere zugänglich werden.** | Offene Registrierung, aber abgesichert: E-Mail-Bestätigung an; eigener Mailversand über Resend (Skill Schritt 7), weil der eingebaute Versand nur an Team-Mitglieder geht; Passwort-Mindestlänge; Schutz gegen Bots (CAPTCHA oder Rate Limits). Die App zeigt nach der Registrierung «Bestätige deine E-Mail» (der Code dafür existiert schon). | **Hoch:** ungeprüfte Adressen und Bot-Konten, fremde Personendaten ohne Vorbereitung | M | A (Supabase Auth, Resend, DNS), CC (Texte, Passwortregel, Bestätigungs-Route) |
| 2 | Konten | Ob der zweite Faktor auf GitHub, Supabase, Vercel und Notion aktiv ist, lässt sich nicht prüfen. Auch die Pflicht dafür in der GitHub-Organisation ist mit dem Token nicht lesbar. | Zweiter Faktor auf jedem Konto, Pflicht in der Organisation | **Hoch, falls er fehlt** | S | A (Frage 2) |
| 3 | Supabase: Backups und Plan | Das Projekt wurde über die Supabase-Integration von Vercel angelegt; die Variablen tragen deren Konfiguration. Der Plan ist vermutlich Gratis, darauf deutet der Keep-Alive-Cron hin. Backups und Region sind unbekannt. `vercel.json`, `app/api/keepalive/route.ts` | Backups geprüft. Ein Produkt mit echten Nutzern gehört in die Pro-Organisation der Firma (Skill Schritt 2). Für den Umzug aus dem Vercel Marketplace gilt eine eigene Anleitung. | **Hoch** für die eigenen Trainingsdaten, falls es keine Sicherung gibt | S–M | A (Frage 3) |
| 13 | Datenschutz | Die App hat weder Datenschutzerklärung noch Impressum. | Beides vorhanden und bei der Registrierung verlinkt, bevor Fremde eingeladen werden (DSG). Dazu ein Weg, das eigene Konto samt Daten zu löschen. | **Hoch**, weil die Registrierung offen bleibt (Entscheid zu Befund 1) | S–M | A (Texte), CC (Seiten, Konto löschen) |
| 4 | Vercel: Region | Functions laufen in **`iad1` (Washington, USA)**, gemessen am Production-Deployment vom 9.12.2026. `vercel.json` setzt keine Region. | `"regions": ["fra1"]` in `vercel.json` | **Mittel:** Jede Anfrage mit Personendaten läuft über die USA. Liegt die Datenbank in Europa, kommt zusätzliche Latenz dazu. | S | CC |
| 5 | GitHub | Das Repository ist **öffentlich**. In der ganzen Historie liegen keine Schlüssel oder Passwörter. Werbe-Mails und Bot-Abfragen zeigen aber, dass es gelesen wird. | Private | **Mittel:** Aufbau, Schema und Schwachstellen sind öffentlich, auch diese Datei | S | A (Settings → Danger Zone). Vorher Frage 5 klären: Kann das Vercel-Team private Repos der Organisation deployen? |
| 6 | GitHub | Für `main` gibt es kein Ruleset; `GET …/rulesets` liefert `[]`. | Ruleset nach Schritt 1: Löschen und Force-Push gesperrt, PR Pflicht, nur Squash, Bypass-Liste leer | **Mittel:** Direkte Pushes auf `main` sind möglich, auch mit dem Token des Containers. | S | A |
| 7 | Claude Code: Connectors und Regeln | Kein `disableClaudeAiConnectors`, weder in `/root/.claude/settings.json` noch in `.claude/settings.json`. Die claude.ai-Connectors für Notion, Supabase und Vercel sind verbunden und zeigen teils auf fremde Organisationen. `CLAUDE.md` enthält weder die topinserate-Regel noch «Claude Code merged nie», noch einen Abschnitt zu Autonomie und Eskalation. Es gibt keinen projekteigenen Notion-MCP und keine `.claude/agents/`. | Connectors aus (Schritt 3, Punkt 7). Eigener MCP `notion-my-gym-tracker` (Schritt 5). Die Regeln stehen in `CLAUDE.md` (Arbeitsweise, Schritt 4 und 8). | **Mittel:** Claude Code könnte aus Versehen in einer fremden Organisation lesen oder schreiben. | S | A (Container-Einstellung, Notion-Login), CC (Repository) |
| 8 | Datenbank (Regel 1) | Das Schema ist eine Datei, die von Hand im SQL-Editor ausgeführt wird. Es gibt kein `supabase/migrations`. `supabase/schema.sql` | Jede Änderung ist eine Migrationsdatei. Ausgangspunkt ist eine Baseline des heutigen Stands. | **Mittel:** Repository und Produktion können auseinanderlaufen. Die nächsten Aufgaben («Übung archivieren», «Varianten bearbeiten») ändern das Schema. | M | CC (Baseline), A (Abgleich mit der Produktion) |
| 9 | Datenbank (Regel 2) | RLS ist auf allen drei Tabellen aktiv, mit `auth.uid() = user_id` für jede Operation. Tests dazu gibt es keine, und die Advisors wurden nicht geprüft. `supabase/schema.sql` | pgTAP-Tests, die RLS belegen, in GitHub Actions ausgeführt. Advisors ohne Befund. | **Mittel:** Ein Fehler in einer künftigen Policy fällt nicht auf. | M | CC (Tests), A (Advisors, Frage 6) |
| 10 | Testdaten (Regel 3) | Im Produktivprojekt liegen ein E2E-Testkonto mit einer echten Gmail-Domain und Testübungen («E2E …»). | Erkennbar erfundene Daten (`…@example.com`), getrennt von echten Daten, vor dem Stichtag entfernt | **Mittel:** Die Adresse könnte einer realen Person gehören, und Test- und Echtdaten sind vermischt. | S–M | A (Konto im Dashboard), CC (Testübungen über die UI, sobald Löschen existiert) |
| 11 | Vercel: Team und Plan | Das Projekt liegt in einem persönlichen Team des Kontos, nicht im Pro-Team aus dem Skill. Der Plan ist über die Verbindung nicht lesbar; frühere Sitzungen gingen von Hobby aus (Cron höchstens täglich, Logs etwa eine Stunde). | Pro-Team. Hobby ist nur für nicht-kommerzielle Nutzung erlaubt. | **Mittel**, sobald das Produkt kommerziell wird, vorher tief | S | A (Frage 5) |
| 12 | Qualität | Es gibt keine CI (`.github/` fehlt) und keine Status-Checks. Lint und Typprüfung laufen nur lokal. | Workflow mit Lint, Typprüfung, Build und RLS-Tests. Danach Status-Checks im Ruleset. | **Mittel** | M | CC (Workflow), A (Ruleset) |
| 14 | Vercel: Variablen | Die Supabase-Integration hat in Production Geheimnisse abgelegt, die der Code nicht nutzt: `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_SECRET_KEY`, `POSTGRES_PASSWORD`, `POSTGRES_URL*`. Sie sind als «sensitive» markiert, die Grep-Suche im Code findet keine Verwendung. | Nur Variablen, die die App braucht | **Niedrig bis mittel:** Ein Fehler in einer Function oder ein Teammitglied hätte Vollzugriff auf die Datenbank. | S | A (in Vercel entfernen, sofern die Integration es zulässt) |
| 15 | Dependabot | Mit dem Token nicht lesbar (403). `npm audit --omit=dev` findet 0 Lücken. | Alerts und Security Updates an | **Niedrig bis mittel** | S | A (Frage 4) |
| 16 | GitHub | Merge-Commit, Rebase und Squash sind alle erlaubt. Gemergte Branches werden automatisch gelöscht. | Nur «Allow squash merging» | **Niedrig** | S | A |
| 17 | Container und Node | Dockerfile und `docker-compose.yml` fehlen im Repository, `IS_SANDBOX` ist nicht gesetzt. Node 24 läuft im Container und auf Vercel (`nodeVersion 24.x`); in `package.json` fehlt `engines`. Der Containername ist unbekannt (Frage 7). | Dockerfile und Compose nach Schritt 3, Name `my-gym-tracker-box`. Node 26 (aktuelle LTS) im Container, in der CI, in `engines` (`"26.x"`) und damit auf Vercel. | **Niedrig:** Die Umgebung ist nicht reproduzierbar. | S | CC (Dateien), A (Neubau) |
| 18 | Repository-Hygiene | `.claude/settings.local.json` ist seit dem ersten Commit versioniert. Der Inhalt sind nur Berechtigungen, keine Geheimnisse. `.env.example` fehlt. | `settings.local.json` aus dem Repository nehmen und in `.gitignore` aufnehmen. `.env.example` mit den Variablennamen. | **Niedrig** | S | CC |
| 19 | Schlüssel | Die App nutzt `NEXT_PUBLIC_SUPABASE_ANON_KEY`, also den alten JWT-Schlüssel. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` steht in Vercel nur für Production bereit. `lib/supabase/*`, `app/api/keepalive/route.ts` | `sb_publishable_` in Production, Preview und `.env.local`, Code umgestellt | **Niedrig:** Die alten Schlüssel lassen sich nicht einzeln zurückziehen und werden abgekündigt. | S | A (Preview und `.env.local`), CC (Code) |
| 20 | Weiterleitungen | Der Proxy bildet Weiterleitungen aus `request.nextUrl`. `lib/supabase/proxy.ts:64` | Nur aus einer Liste erlaubter Adressen (`APP_ORIGINS`) | **Niedrig:** Auf Vercel ist der Host fest, und es gibt nur zwei interne Ziele. Relevant wird es mit Magic Link und Container-Ports. | S | CC |
| 21 | Betrieb | Es gibt keine Überwachung. Der Keep-Alive ist mit `CRON_SECRET` geschützt und funktioniert. | Benachrichtigung bei Fehlern, zumindest beim Keep-Alive | **Niedrig** | S–M | A, CC |
| 22 | HTTP-Header | `next.config.ts` setzt keine Security-Header wie `X-Frame-Options` oder `Referrer-Policy`. | Grundlegende Header | **Niedrig** | S | CC |
| 23 | Supabase-Skill | Die Best Practices von Supabase fehlen im Repository. | `supabase-postgres-best-practices` als Kopie in `.claude/skills/`, auf einen Commit festgelegt. Die Sicherheits-Checkliste kurz in `CLAUDE.md`. | **Niedrig** | S | CC |

Regel 4 (was buchhalterisch relevant ist, bleibt unveränderbar) ist **nicht anwendbar**, weil es keine Rechnungen gibt. Mail (Resend) wird mit Befund 1 nötig; dann gilt Skill Schritt 7.

**Erfüllt:**
- RLS auf allen Tabellen.
- Keine Geheimnisse in der Git-Historie (Suche nach `sb_secret_`, JWT, Tokens, Projekt-URL).
- `.env.local` wird ignoriert, `CRON_SECRET` steht nur dort und in Vercel als «sensitive».
- Der Keep-Alive ist geschützt.
- Der fine-grained Token im Container hat keine Admin-Rechte für Schutzregeln.
- Gemergte Branches werden automatisch gelöscht.
- Die Produktionsabhängigkeiten haben keine bekannten Lücken.
- Im Container liegen weder Secret Key noch DB-Passwort.
- Vercel Standard Protection ist aktiv: Deployment-URLs sind geschützt, nur die Production-Domain ist öffentlich.
- Next.js steht auf 16.x.

## Stand der Umsetzung

| Befund | Stand |
|---|---|
| 4 Region `fra1` | erledigt (#15) |
| 7 Regeln für Claude Code, Connectors aus, Agenten | erledigt (#10) |
| 8 Baseline-Migration | erledigt (#14) |
| 9 RLS-Tests (28 pgTAP-Checks in CI) | erledigt (#14); Advisors offen (Frage 6) |
| 12 CI | erledigt (#13); Status-Check im Ruleset offen (A) |
| 18 `settings.local.json`, `.env.example` | erledigt (#11) |
| 22 Security-Header | erledigt (#12); CSP ohne Nonces (#28) |
| 17 Node 26, Dockerfile und Compose | erledigt (#23); Umzug in den neuen Container durch A (optional) |
| 19 Publishable Key | Code erledigt (#22, mit Rückfall); Variable in Vercel und `.env.local` durch A |
| 23 Supabase-Skill und Checkliste | erledigt (#24) |
| 13 Datenschutz, Impressum, Konto löschen | erledigt (#19, #20); Angaben in Vercel gesetzt, SQL ausgeführt, Löschen in der Produktion getestet. Offen: DPA Supabase und Region (A) |
| 1 Registrierung absichern | Code erledigt (#26 Bestätigung mit Button, Passwortregel, erneut senden; #27 «Passwort vergessen»). Offen: Resend, SMTP, Vorlagen und «Confirm email» in Supabase durch A |
| 20 Weiterleitungen | erledigt (#26): Next macht Proxy-Weiterleitungen auf denselben Host relativ, `/auth/confirm` antwortet relativ; `APP_ORIGINS` ist nicht nötig |

## Fragen an A-Lee (nur im Dashboard sichtbar)

1. **Supabase → Authentication → Users:** Wie viele Konten gibt es, und gehört eines davon weder dir noch dem Testkonto? Davon hängt ab, ob der Stichtag schon hart ist.
2. **Zweiter Faktor:** Ist er auf GitHub, Supabase (Organisation → Team zeigt MFA ✓/✗), Vercel und Notion aktiv? Ist in der GitHub-Organisation ZEONEQ-LLC «Require two-factor authentication» an?
3. **Supabase:**
   - In welcher Organisation und welchem Plan liegt das Projekt? Ist es eine von Vercel verwaltete Organisation (Marketplace)?
   - Welche Region hat es?
   - Was zeigt Database → Backups?
   - Wie viele aktive Gratisprojekte hast du insgesamt? Das Limit ist zwei pro Konto.
4. **GitHub → Settings → Code security:** Sind Dependabot Alerts und Security Updates an?
5. **Vercel → Settings → Billing des Teams:** Ist das Team Hobby oder Pro? Kann es private Repositories der Organisation deployen? Das ist die Voraussetzung für Befund 5. Soll das Projekt ins Pro-Team aus dem Skill umziehen?
6. **Supabase → Authentication und Advisors:**
   - Welche Mindestlänge gilt für Passwörter? Die App prüft nur «nicht leer».
   - Welche Site URL und Redirect URLs sind eingetragen, und ist eine mit `/**` dabei?
   - Ist «Enforce SSL» unter Database → Settings an?
   - Welche Meldungen zeigen Security Advisor und Performance Advisor?
7. **Mac:**
   - Wie heisst der Container in OrbStack, und wurde er aus einem `docker-compose.yml` gebaut?
   - Gibt es den Kurzbefehl «Claude Code my-gym-tracker» (Schritt 3a), mit `until docker info …` und `-w /projekt`?

## Vorgeschlagene Reihenfolge

1. Vor der ersten fremden Person: Befunde 1 und 13, also Bestätigung der E-Mail, Resend, Datenschutz und Impressum.
2. Fragen 1–3 beantworten. Danach ist klar, ob Backups oder ein Planwechsel dringlich sind.
3. Befunde 2, 5, 6 und 16: GitHub-Einstellungen, danach Repository auf privat.
4. Befund 7: Connectors abschalten, Regeln in `CLAUDE.md`, Notion-MCP für den Backlog.
5. Befund 4: Region `fra1`, ein kleiner PR mit grosser Wirkung.
6. Befunde 8, 9 und 12, vor den nächsten Schemaänderungen («Übung archivieren»).
7. Den Rest nach und nach, jeweils als eigener PR.
