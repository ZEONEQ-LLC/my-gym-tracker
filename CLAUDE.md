# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A mobile-web **Gym Tracker** built with Next.js 16 (App Router, Turbopack), React 19, TypeScript 6 and Tailwind CSS v4, backed by **Supabase** (email+password auth, Postgres with Row-Level Security) and deployed on **Vercel**. Each user has their own account and sees only their own data. UI strings are German. The UI follows the second design (`design_handoff_gym_tracker/v2/`, packages 1–9 on the branch `design-v2`; until the owner merges it, `main` still shows the first one).

**`design_handoff_gym_tracker/` is reference only** — never import from it; it is excluded in `tsconfig.json` and `eslint.config.mjs`. `v2/` is the current design and the source of truth for visuals and interaction: start with `v2/00-MASTER.md`. `v1/` is the original prototype with its own `CLAUDE.md`; use it only for the data model and the business rules in its README, never for visuals.

## Commands

```bash
npm run dev        # dev server (localhost:3000)
npm run build      # production build
npm run lint       # eslint . (flat config — Next 16 removed `next lint`)
npm run typecheck  # tsc --noEmit
```

Requires `.env.local` (copy `.env.example`) with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` as fallback; gitignored). Without them the proxy throws on every request. `CRON_SECRET` is only needed to call `/api/keepalive` (never print its value).

There is **no unit-test suite**. CI (`.github/workflows/ci.yml`) runs lint, typecheck and build on every PR and on `main`, with placeholder Supabase values. Verify changes by running the app in a browser: data lives in Supabase and is fetched client-side, so behaviour only exists at runtime. Playwright is a devDependency for this — load the browser once (`npx playwright install chromium`, system deps via `npx playwright install-deps chromium`), start the dev server, and drive the running app with a throwaway script kept outside the repo. Wait for hydration (`waitUntil: "networkidle"`) before typing into forms, or React resets the controlled inputs. Don't add a test runner or "verify by importing selectors" — go through the real UI. Browser verification needs a Supabase account; prefer reusing an existing test account over signing up new users (ask the user for credentials).

When running in OrbStack, start with `npm run dev -- -H 0.0.0.0` so the host can reach it at `http://my-gym-tracker.orb.local:3000` (or `http://localhost:3000` via port-forward). The reproducible container is `docker/Dockerfile` + `docker-compose.yml` (`my-gym-tracker-box`, host port 3200, `/root` in a volume); README «Container» describes the move from the old one.

## Architecture

Three layers; components never touch storage directly:

1. **`lib/domain/`** — pure, framework-free logic. No React, no storage.
   - `types.ts` — `Exercise`, `HistoryEntry`, `SetEntry`, `Profile`, `GymData`.
   - `selectors.ts` — view-models (`vmGroups`, `vmDetail`, `vmProgress`, `vmSessions`, `vmEntry`, `vmArchive`, `vmAvatar`) plus `firstListedId` (the `/` preview), `topW`, `bestTopWeight`, `progressToday`. `vmProgress` (Verlauf) has one row per exercise and one per variant, the biggest gain as head (otherwise the training days, never a loss) and the weeks labelled with their ISO calendar week (`isoWeek` in `date.ts`). All derived state (done-today, streaks, deltas, weekly consistency) is computed here, never stored. An exercise with variants is only done today once every variant was logged that day; until then the list card shows a `1/2` counter, quick-logs the first open variant and shows that variant's settings and weight.
   - `categories.ts` — the 7 anatomical categories (`CATEGORIES`, list order), `groupOrder` (the 7, then every other category in use), `categoryOf` (case and spaces folded onto the 7, empty → «Weitere»), `canonicalCategory`. Categories stay free text in `exercises.category`: no migration, and existing rows are never rewritten (old «Beine & Rumpf» / «Oberkörper» show as their own groups after the 7 until the user moves them).
   - `variants.ts` — variant editing rules: rename, remove/restore, add, split into its own exercise, name validation. A removed variant that still has trainings is **archived**, derived from history (a variant name with entries that is no longer in `ex.variants`), so there is no column for it; its settings stay in `ex.settings` for a restore. `variantOptionsForEntry` keeps an archived variant selectable when editing its own training (otherwise `keyFor` would silently move it to the first variant).
   - `drafts.ts` — form draft shapes + builders (`buildLogDraft` prefill rule, `buildEditDraft`/`applyEditDraft`, `buildNewExercise`), `keyFor` (falls back to the first variant for unknown variant names), `slugify`, `logHasValidSet`. Properties are `ParamDraft` rows whose `scale` (rail 1–8, 1–10, A–H or text, from `paramScale`) is fixed when the row enters the draft or is changed in its Sheet, never per render, so a rail can't change under the finger. `applyEditDraft` only replaces the stored category when the user picked another one.
   - `date.ts` — local-ISO date helpers. `migrate.ts` — legacy blob migration (only used by the localStorage repo). `seed.ts` — 8 demo exercises (dev only).

2. **`lib/data/`** — storage + React data access.
   - `repository.ts` — the async `GymRepository` interface. Every method takes `userId`; mutations return the full updated `GymData`.
   - `supabase-repository.ts` — **the active implementation**. Maps snake_case ↔ camelCase, `category` ↔ `group`, `jsonb` for `settings`/`sets`. `jsonb` does not keep key order, so the repository stores the order of the properties under the key `""` inside `settings` and removes it again on load. Mutations re-`load()` so the cache always holds a consistent snapshot. `upsertExercise` writes only the exercise row (never `archived_at`, so a settings save can't un-archive); archiving has its own `setExerciseArchived`. `deleteExercise` refuses exercises that have trainings — those are archived instead (`archivedAt` set: hidden from the list via `activeExercises`, still counted in Verlauf and Statistik). `renameVariant` and `splitVariant` move trainings first and write the exercise row last (no transaction; a retry repairs a half-done run). History is otherwise owned by `addHistoryEntry` / `updateHistoryEntry` / `deleteHistoryEntry` (an update that matches no row throws).
   - `local-storage-repository.ts` — kept as a reference implementation, not wired in.
   - `index.ts` — the factory (`getRepository`), the only place that picks the backend.
   - `hooks.ts` — TanStack Query hooks. One query `["gym", userId]` per user, disabled until a user is signed in; mutations write through the repo and `setQueryData` the returned `GymData`.

3. **`lib/supabase/`** — auth plumbing (current `@supabase/ssr` App Router pattern).
   - `env.ts` — the one place that reads URL and key (publishable key, falling back to the legacy anon key; a `sb_secret_` value fails the build).
   - `client.ts` / `server.ts` — browser and server clients.
   - `proxy.ts` — `updateSession`: refreshes the session and gates routes; called from the root `proxy.ts` (Next 16's replacement for `middleware.ts`, runs on Node). `AUTH_PATHS` (`/login`, `/registrieren`) are for signed-out users only; `OPEN_PATHS` (`/willkommen`, `/impressum`, `/datenschutz`, `/auth/confirm`, `/auth/bestaetigen`) are reachable either way. Signed-out visitors of `/` see `/willkommen` through a rewrite, except at `/?app`, where the installed app starts (`app/manifest.ts`): that goes to `/login`. Exact path match, everything else is gated.
   - `account.ts` — `deleteOwnAccount()`: calls the `delete_own_account()` function (deletes the auth user; all tables cascade) and signs out locally. Kept out of `GymRepository` because it acts on the auth user, not on `GymData`. The function is the one approved `security definer` function in `public` (owner, 10.12.2026); don't add more without asking.
   - `passkeys.ts` — passkeys (WebAuthn) as an additional sign-in next to the password, through Supabase's passkey API: sign-in (button and e-mail autofill), add, list, remove, German error texts. The UI appears only when the browser supports WebAuthn and `passkeys_enabled` is true in the public auth settings (dashboard: Authentication → Passkeys), so the switch needs no deploy. The Relying Party ID is the production host, so passkeys only work on Production, not on previews or localhost (the button there answers «nur unter der Hauptadresse»). Moving to an own domain: keep the RP ID, add the new origin in the dashboard and serve `/.well-known/webauthn` on the old host (Related Origin Requests; Chrome and Safari only), or every existing passkey stops working. Test on Production with a Playwright virtual authenticator (CDP `WebAuthn.addVirtualAuthenticator`) on the E2E account and remove the passkey afterwards (owner's OK, 11.12.2026).
   - `auth-messages.ts` — German auth error texts, `MIN_PASSWORD_LENGTH` (keep equal to the Supabase setting and `supabase/config.jsonc`), the confirm redirect URL and the `/login?bestaetigung=…` notices.
   - `use-user.tsx` — `AuthProvider` + `useUserId()`, kept in sync via `onAuthStateChange`.

4. **`app/` + `components/`** — UI. Routes:
   - `/willkommen` — public landing page (prerendered, `components/gt/landing.tsx`). Its canonical address is `/`.
   - `/registrieren` — the form of `/login` (`components/auth/login-form.tsx`), opened on «Konto erstellen».
   - `/login` — sign in / sign up (`components/auth/login-form.tsx` in `AuthScreen`), plus «Mit Passkey anmelden» (in the installed app above the form) and passkeys in the e-mail autofill when available. Mode switches move the address with `history.replaceState`, so the typed e-mail stays. **Never gate it**, or users lock themselves out.
   - `/impressum`, `/datenschutz` — public legal pages (server components, prerendered). Operator name, address and e-mail come from the server-only env vars `LEGAL_*` (see `.env.example`), because the public repo must not contain real addresses; without them the pages show «Angaben folgen.». Update `LEGAL_UPDATED` in `lib/legal.ts` with every text change, and the Datenschutz text whenever a data flow changes (new service, analytics, storage, region).
   - `/auth/bestaetigen` + `/auth/confirm` — e-mail link flow (sign-up confirmation and password reset). The templates (`supabase/templates/`) link to `/auth/bestaetigen?token_hash=…`, a page whose button POSTs the token to `/auth/confirm` (same-origin check, `verifyOtp`), so link scanners can't use up the one-time token and opening a link alone signs nobody in. `/auth/confirm` GET also redeems `?code=` from Supabase's default template (PKCE, same browser only). Answers are 303 with a **relative** `Location` (never built from the Host header or container ports); after a `token_hash` link the target is fixed per type (`confirmTargetFor`: sign-up → `/`, recovery → `/passwort-neu`); `next` for PKCE codes only from `CONFIRM_NEXT_PATHS`; link types only from `CONFIRM_OTP_TYPES`. Failures go to `/login?bestaetigung=fehler` (a PKCE code opened in another browser to `?bestaetigung=ok`, a neutral «melde dich an»).
   - `/passwort-neu` — set a new password (signed in, gated). Reached after a reset link; «Passwort vergessen?» on `/login` requests it (same answer whether or not the account exists). After saving it ends the other sessions (`signOut({ scope: "others" })`) and, with passkeys on, points to Profil → «Passkeys», because passkeys survive a password change.
   - `/api/keepalive` — Supabase keep-alive for the Vercel cron. Excluded from the proxy matcher (the cron has no session) and guarded by `Authorization: Bearer $CRON_SECRET` instead; must stay a dynamic route so every call reaches Postgres.
   - `(shell)/` route group = tab shell (`AppShell`: tab bar on phones, side rail from 720px): `/` (Übungen), `/verlauf`, `/profil` (includes logout, «Passkeys», «Konto löschen» and the avatar). On `/` and every `/uebung/…` screen the layout renders the list itself (`components/exercise/exercise-list.tsx`, stays mounted) and puts the route into AppShell's detail column (Bild 08): from 1080px list and screen stand side by side and `/` previews the first exercise; below 1080px an open `/uebung` screen covers list and tab bar like a pushed screen. Only CSS container queries decide the layout (no width in JS, so no hydration mismatch); `ScreenHeader` only looks up what scrolls (column or window) again on resize. On phones the hidden `/` preview still renders (accepted cost of that rule).
   - `/archiv` (outside the group, no tab bar): archived exercises with "Zurückholen". Linked from the bottom of the Übungen list when something is archived.
   - `(shell)/uebung/` (in the detail column, see above; `Screen` from `components/ui/screen.tsx` notices that through `InColumn`): `neu`, `[id]` (`components/exercise/exercise-detail.tsx`), `[id]/eintragen`, `[id]/einstellungen`, `[id]/varianten` (manage variants, linked from Einstellungen), `[id]/training/[entryId]` (one logged session; delete with inline confirm) and `[id]/training/[entryId]/bearbeiten` (edit it). Log and edit share `components/exercise/session-fields.tsx`; a variant switch re-prefills the sets when logging but keeps them when editing.
   - Navigation between list↔detail↔log goes back with `useBack()` from `components/ui/screen.tsx` (also the default of `ScreenHeader`): `router.back()` when an entry of this site is behind the current one (`navigation.canGoBack`, older browsers: loaded path and referrer), otherwise `router.replace("/")`. So a screen the installed app starts on directly never leads out of the app. Use it instead of `router.back()`.
   - `components/layout/` — `useStandalone()` (installed app, `useSyncExternalStore`, false on the server) and the install hint: `InstallHint` in the list (phone in the browser, at least one exercise, closing remembered in `localStorage`), `InstallSection` in Profil, `InstallListener` in the root layout so Chrome's `beforeinstallprompt` is caught on every page.

**Database:** the schema lives in `supabase/migrations/` (rule 1: every schema change is a new migration file, nothing by hand in the dashboard). The baseline `20261210000000_baseline.sql` (formerly `supabase/schema.sql`) defines `profiles`, `exercises` (PK `(user_id, id)` where `id` is the slug), `history_entries` (composite FK → exercises, `on delete cascade`), RLS policies (`auth.uid() = user_id` for every operation) and the `handle_new_user` trigger that creates a profile on signup. The owner applies new migration files in the Supabase SQL editor after merge (never run SQL against the hosted project yourself); keep them idempotent. `supabase/tests/*.test.sql` are pgTAP tests that prove RLS; the `DB` workflow runs them on a local stack (`supabase db start` + `supabase test db`, CLI pinned in the workflow). Add a test for every new table or policy. There is no Docker in the container, so these tests only run in CI. Email confirmation is still **off** in Supabase Auth, so signup logs in directly; the code also handles it switched on (no session after signup → «Bestätige deine E-Mail», link → `/auth/confirm`, «Bestätigungs-E-Mail erneut senden» on login).

**Database checklist** (details: `.claude/skills/supabase-postgres-best-practices/`, a pinned copy of Supabase's skill; load it before any schema, policy or function change):
- Every table: RLS on, policies `to authenticated` with `(select auth.uid()) = user_id` (evaluated once per query, not per row), and a pgTAP test. Migration `20261210200000_rls_select_auth_uid.sql` moved the baseline policies to this form; `policies.test.sql` guards it.
- Index columns used in policies and foreign keys.
- `security definer` only with `set search_path = ''`, an `auth.uid()` check inside, and `execute` revoked from `public`/`anon`; keep such functions out of exposed schemas. The one approved exception is `public.delete_own_account()`; trigger functions such as `handle_new_user` are fine, since they cannot be called directly.
- Nothing is granted to `anon`; the service-role/secret key never goes into the app.
- Migrations are idempotent (`if not exists`, `create or replace`).

## Conventions & gotchas

- **Client-side data.** Pages that read data are `"use client"` and render a loading state until `useGymData()` resolves. Don't move data reads into Server Components.
- **No state initialisation in effects.** The `react-hooks/set-state-in-effect` rule (Next 16) forbids it. Pattern used by the form pages: the page handles loading/not-found, then renders an inner form that receives the loaded entity, initialises state via `useState(() => build…Draft(...))`, and is reset by a `key` prop. React to user choices (e.g. variant switch) in event handlers.
- **Drafts are string-typed** (raw input) and parsed to numbers only on save. Mirror this when adding form fields.
- **Colours.** Five colours plus black and white, as eight CSS variables in `app/tokens.css`: `accent`, `stage`, `app`, `surface`, `ink`, `ink-2`, `line`, `on-accent`. Use them through Tailwind (`bg-accent`, `text-ink`, …); never hard-code a colour and never add one. Text on `accent` is `on-accent` (black), never white, and orange is not a text colour. The theme follows the device (`prefers-color-scheme`, no script); `data-theme` pins it for a subtree. Users no longer choose an accent: the column `profiles.accent` and `Profile.accent` stay in the data, unused.
- **Design system** = `components/gt/` (own React components without dependencies, `gt.css`, API in `design_handoff_gym_tracker/v2/design/index.d.ts`). Build screens from these before writing own markup; `components/gt/screens.tsx` shows how they fit together. Everything with `href` goes through `next/link` via `GtProvider`. Fonts are self-hosted through `next/font/local` (Hanken Grotesk for text, Anybody with its width axis for titles and numbers).
- **Text styles, not font sizes.** New code uses the classes from `app/tokens.css`: `screen-title`, `title`, `text`, `label`, `caption`, `micro` and `num-sm` to `num-xl`. They already have the larger type the owner needs (smallest 14px), so don't scale them again and never write `text-[Npx]` or font sizes of your own.
- **No device frame.** Screens fill the viewport and respect `env(safe-area-inset-*)`. Inside the tab shell the width decides (`@container` in `gt.css`): one column, side rail from 720px. Pushed screens use `Screen` from `components/ui/screen.tsx`: header and footer span the full width, the content stays one column (560px; 760px in the detail column on wide screens). Lists are stacks, never tiles side by side. Don't put `position: fixed` inside `.gt-app`: on older Safari it sticks to the container, not to the screen.
- **New accounts start empty.** Seed/reset live under "Entwicklung" on the Profil screen and act on the signed-in user's Supabase rows; don't auto-seed.
- **App icons are generated.** `scripts/generate-icons.mjs` holds the single SVG design and writes `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png` and `public/icons/*`; change the script and run `npm run icons`, never edit the outputs. The proxy matcher excludes `manifest.webmanifest` (browsers fetch it without cookies); Next can't add `crossorigin="use-credentials"` to the manifest link, so Vercel-Authentication-protected deployments can't serve it.
- **Content-Security-Policy** lives in `next.config.ts` (with the other security headers): no nonces, so scripts and styles allow `'unsafe-inline'`; `connect-src` allows only the app and the Supabase origin. A new external service (analytics, fonts, images, another API) must be added to the matching directive, or the browser blocks it. Check for violations in the browser console after such a change.
- When adding derived/computed values, put them in `lib/domain/selectors.ts` as pure functions — keep components thin.

## Deployment & workflow

- Vercel is linked to the GitHub repo: every PR gets a **Preview**, merges to `main` deploy **Production**.
- `NEXT_PUBLIC_SUPABASE_*` must be set in Vercel for **both Preview and Production**; missing vars show up as `MIDDLEWARE_INVOCATION_FAILED` (500 on every route).
- Workflow: feature branch → PR → squash merge. Don't push to `main` directly. GitHub auto-deletes merged branches.
- **Supabase free tier pauses after 7 days of inactivity.** `vercel.json` schedules a daily Vercel Cron (Hobby plan: max once per day) hitting `/api/keepalive`, which runs one `count` query. It only runs on the Production deployment and only works if `CRON_SECRET` is set in Vercel Production (otherwise every call is a 401 and the project will pause).

## Autonomy and escalation

The owner runs several projects in parallel and wants as little back-and-forth as possible. Work through the backlog and `docs/AUDIT.md` on your own; interrupt only for what only the owner can do.

**Decide yourself:**
- architecture within the existing three layers;
- implementation, refactorings and tests;
- dependency bumps for patch and minor versions;
- fixing lint, type and build errors;
- order of work, one PR per topic.

Record non-obvious decisions in the PR description.

**Escalate to the owner only for:**
- accounts, plans and billing;
- dashboard settings (Supabase, Vercel, GitHub settings);
- secrets;
- running SQL against Supabase (the owner runs it);
- product or business decisions with no sensible default;
- changing or deleting existing user data.

**When blocked:** note the question with a recommendation, continue with the next item, and send all questions together at the end of the work block, not one at a time. Also put each question in the backlog as "Frage an A-Lee: …" with Belongs to = `Me`.

**Work loop per item:**
1. Plan. Use `architekt` for schema or cross-layer changes.
2. Implement.
3. Run `npm run lint`, `npm run typecheck` and `npm run build`.
4. Verify in the running app with `tester`.
5. Review with `reviewer-code`, and with `reviewer-sicherheit` when auth, RLS, the proxy, `app/api`, `supabase/` or env vars are touched.
6. Fix the findings.
7. Open the PR, wait for green checks, merge and check Production (see "Merging" under Hard limits).
8. Update the backlog with `notion-pfleger`.

At the end of a work block, give one short report: what was built, what is open, and which questions there are.

**Subagents** (`.claude/agents/`) have their model and effort fixed in their front matter:

| Agent | Model | Effort |
|---|---|---|
| `architekt` | Opus | high |
| `reviewer-sicherheit` | Opus | high |
| `reviewer-code` | Sonnet | medium |
| `tester` | Sonnet | medium |
| `notion-pfleger` | Haiku | low |

Main session: Opus, medium effort. Use xhigh or max only after two failed attempts. Never use Fable without the owner's approval.

## Skills

- Before starting a task, check the available skills and use the most specific one that fits. Don't ask Ali to name it when the task is clear.
- If several skills apply, combine them into one coherent result, not separate partial outputs.
- If no skill fits, just do the task. Don't force one.
- Project rules (this repo's CLAUDE.md and project skills) take precedence over generic skills.
- If a skill that isn't installed would clearly help, name it and its source and ask before installing. Only from trusted sources (Anthropic's official marketplace or our own GitHub repos). Never install a skill or run its scripts without approval.
- When a workflow repeats across sessions, suggest turning it into a skill.
- State in one line which skill(s) you used.

## Hard limits

- **Merging (owner's decision, 10.12.2026): Claude Code merges its own PRs**, with `gh pr merge <n> --squash`. A merge deploys Production at once, and `main` has no ruleset that enforces checks yet, so these rules are the gate:
  1. Only when every check is green (`check`, `rls` if it ran, Vercel). Never `--admin`, never past a failing or pending check, never push to `main` directly.
  2. Only after the work loop: `tester` for UI changes, `reviewer-code`, and `reviewer-sicherheit` where required; findings fixed or justified in the PR.
  3. Dependent PRs in order; after a rebase, wait for the checks again.
  4. A PR with a migration must also work before the owner has run the SQL (clear German message, no crash). Put the SQL in the end-of-block report and in Notion under "Me".
  5. After the merge, wait for the Production deployment of the merge commit and smoke-test the public domain (`/login` 200, the changed pages). If Production breaks, revert through a new PR, merge it, and report.
  6. Never merge PRs that change or delete existing user data, PRs by other people, or PRs the owner marked as not to be merged.
- **topinserate.ch is off-limits on every platform**: the GitHub repo, the Vercel projects `topinserate-*`, the Supabase organisation bazaarX and the Notion workspace "Ali's Workspace". Don't read or change any of it, not even in an audit, unless the owner explicitly asks.
- **Notion:** use only the plugin server `plugin:product-management:notion`, authenticated for the workspace Zeoneq (check with `notion-get-self` before writing), and only the "my-gym-tracker Backlog" database (`collection://429a3332-9eb3-8011-ac0b-000b06c099ef`). Never use the claude.ai Notion connector, never touch other backlogs, and don't use the Notion search.
- **Secrets:** never print values from `.env.local` or Vercel. The repo is public, so commits must never contain a project ref, test credentials or real e-mail addresses.
- Don't touch the Supabase project "digital-age db".
- Never bypass Vercel Deployment Protection.

## Version constraints (as of Nov 2026)

- **Next.js docs ship with the package:** `node_modules/next/dist/docs/` matches the installed version — check it before relying on memory for Next APIs. `AGENTS.md` is a managed file that `next dev` writes when it detects an AI agent (disable with `agentRules: false` in `next.config`); keep it committed.

- **Node 26 (current LTS) everywhere:** `engines` `26.x` (Vercel uses it), the CI and `docker/Dockerfile`. Until the owner has moved to the new container, the local one still runs Node 24; npm only warns.
- **TypeScript stays on 6.x:** `typescript-eslint` (peer `<6.1.0`) crashes on TS 7, even though `next build` and `tsc` work with it.
- **ESLint stays on 9.x:** `eslint-config-next`'s bundled `eslint-plugin-react`, `-import` and `-jsx-a11y` only declare support up to ESLint 9.
- **`npm audit`:** clean, dev dependencies included (16.12.2026, after `npm audit fix` without `--force`). Don't force fixes with `overrides`.

## Lizenzierung
- Pläne, Preise, Rechnungen und Sperren führt der zentrale Lizenzdienst der ZEONEQ. In diesem Projekt nichts davon neu bauen.
- Code fragt nie nach einem Plan oder Paket («ist das Team?»), nur nach Modus, Modul oder Menge.
- Feature Flags für die schrittweise Einführung bleiben hier und haben mit der Lizenz nichts zu tun.
- Notfalldaten, Datenexport sowie Auskunft und Löschung werden nie gesperrt.
