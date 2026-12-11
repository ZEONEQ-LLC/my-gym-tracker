// German texts and rules shared by the auth screens (login, register, confirm).

/** Minimum length for new passwords. Keep equal to Supabase → Authentication →
 *  Providers → Email → «Minimum password length» (and `supabase/config.jsonc`). */
export const MIN_PASSWORD_LENGTH = 8;

/** Where Supabase sends the user back from a confirmation e-mail. Only used by
 *  Supabase's default template ({{ .ConfirmationURL }}); our template in
 *  supabase/templates/ builds its link from {{ .SiteURL }}. Supabase honours it
 *  only if the URL is in Authentication → URL Configuration → Redirect URLs,
 *  otherwise it falls back to the Site URL. Browser only. */
export function confirmRedirectUrl(): string {
  return `${window.location.origin}/auth/confirm`;
}

/** Screen where a signed-in user sets a new password (after a reset link). */
export const NEW_PASSWORD_PATH = "/passwort-neu";

/** Where a password-reset e-mail from Supabase's default template leads. Our
 *  template links to /auth/bestaetigen instead (see CONFIRM_OTP_TYPES). The
 *  Redirect URLs list needs `…/auth/confirm**` for the query to match. */
export function recoveryRedirectUrl(): string {
  return `${window.location.origin}/auth/confirm?next=${encodeURIComponent(NEW_PASSWORD_PATH)}`;
}

/** Maps Supabase auth errors to friendly German messages. */
export function germanAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-Mail oder Passwort ist nicht korrekt.";
  if (m.includes("user already registered") || m.includes("already been registered"))
    return "Diese E-Mail ist bereits registriert. Melde dich stattdessen an.";
  const minLength = m.match(/password should be at least (\d+)/);
  if (minLength) return `Das Passwort muss mindestens ${minLength[1]} Zeichen lang sein.`;
  if (m.includes("password should contain"))
    return "Das Passwort braucht Kleinbuchstaben, Grossbuchstaben und Ziffern.";
  if (m.includes("weak") || m.includes("easy to guess") || m.includes("pwned"))
    return "Dieses Passwort ist zu leicht zu erraten. Wähle ein anderes.";
  if (m.includes("should be different from the old password"))
    return "Das neue Passwort muss sich vom bisherigen unterscheiden.";
  if (m.includes("email not confirmed")) return "Bitte bestätige zuerst deine E-Mail-Adresse.";
  if (m.includes("unable to validate email") || (m.includes("email") && m.includes("invalid")))
    return "Bitte gib eine gültige E-Mail-Adresse ein.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Zu viele Versuche. Bitte warte einen Moment und versuche es erneut.";
  return "Etwas ist schiefgelaufen. Bitte versuche es erneut.";
}

/** E-mail link types /auth/confirm accepts (only what the app uses). */
export const CONFIRM_OTP_TYPES: readonly string[] = ["email", "signup", "recovery"];

/** Target after redeeming a token_hash link: fixed per link type, so a sign-up
 *  link can't be pointed at the password screen or the other way round. */
export function confirmTargetFor(type: string): string {
  return type === "recovery" ? NEW_PASSWORD_PATH : "/";
}

/** Allowed `next` targets for PKCE codes (Supabase default templates). */
export const CONFIRM_NEXT_PATHS: readonly string[] = ["/", NEW_PASSWORD_PATH];

/** Notices for /login?bestaetigung=…, set by /auth/confirm. */
export const CONFIRM_NOTICES = {
  ok: { kind: "info", text: "Fast geschafft: Melde dich jetzt mit E-Mail und Passwort an." },
  browser: {
    kind: "error",
    text: "Öffne den Link im selben Browser, in dem du ihn angefordert hast, oder fordere über «Passwort vergessen?» einen neuen an.",
  },
  fehler: {
    kind: "error",
    text: "Der Bestätigungslink ist ungültig oder abgelaufen. Melde dich an, dann kannst du einen neuen Link anfordern.",
  },
} as const;

export type ConfirmNotice = keyof typeof CONFIRM_NOTICES;
