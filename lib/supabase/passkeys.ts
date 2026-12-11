// Passkeys (WebAuthn) as an additional sign-in next to the password, through
// Supabase's passkey API. Browser-only: every function here runs in Client
// Components.
//
// Supabase binds each passkey to the Relying Party ID set in the dashboard
// (Authentication → Passkeys), which is the production host. Passkeys
// therefore only work there, not on Vercel previews or localhost; elsewhere
// the browser refuses and the user sees ERROR_TEXTS.domain. When the app moves
// to its own domain: keep the RP ID, add the new origin in the dashboard and
// serve /.well-known/webauthn on the old host (Related Origin Requests, Chrome
// and Safari only), or existing passkeys stop working.

import { createClient } from "./client";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

export type Passkey = {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
};

/**
 * Outcome of a passkey ceremony. `cancelled`: the user closed the browser
 * dialog or no passkey was available (WebAuthn does not tell the two apart).
 * `expired`: the server challenge ran out while the dialog was open; start again.
 */
export type PasskeyResult =
  | { status: "ok" }
  | { status: "cancelled" }
  | { status: "expired" }
  | { status: "error"; message: string };

/** The name Supabase gives every new passkey. */
const DEFAULT_NAME = "Passkey";

const ERROR_TEXTS = {
  unsupported: "Dieser Browser unterstützt keine Passkeys.",
  domain: "Passkeys funktionieren nur unter der Hauptadresse der App.",
  duplicate: "Auf diesem Gerät ist schon ein Passkey für dein Konto gespeichert.",
  invalid: "Dieser Passkey gilt nicht mehr. Melde dich mit deinem Passwort an.",
  rateLimit: "Zu viele Versuche. Warte kurz und versuche es dann nochmals.",
  generic: "Das hat nicht geklappt. Bitte nochmals versuchen.",
};

/** True when this browser has the WebAuthn API at all. */
export function browserSupportsPasskeys(): boolean {
  return typeof window !== "undefined" && typeof window.PublicKeyCredential === "function";
}

/**
 * Whether passkeys can be offered: the browser supports them and they are
 * switched on in Supabase. Reads the public auth settings (`passkeys_enabled`),
 * so the UI appears or disappears with the dashboard switch, without a deploy.
 * Throws when the settings can't be read (network, 5xx), so the query retries
 * later instead of caching "no".
 */
export async function passkeysAvailable(): Promise<boolean> {
  if (!browserSupportsPasskeys()) return false;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
  if (!res.ok) throw new Error(`auth settings: ${res.status}`);
  const settings = (await res.json()) as { passkeys_enabled?: unknown };
  return settings.passkeys_enabled === true;
}

/** Whether the browser can offer passkeys in the e-mail field's autofill. */
export async function autofillSupported(): Promise<boolean> {
  try {
    return (await window.PublicKeyCredential?.isConditionalMediationAvailable?.()) === true;
  } catch {
    return false;
  }
}

/**
 * Sign in with a passkey. `autofill: true` waits for the user to pick a
 * passkey in the e-mail field's suggestions (Conditional UI, needs an input
 * with autocomplete="username webauthn") instead of opening a dialog. Every
 * call first cancels a pending autofill request. On success the session is
 * stored like after a password login.
 */
export async function signInWithPasskey({ autofill = false } = {}): Promise<PasskeyResult> {
  // The browser allows one WebAuthn request at a time.
  cancelPasskeyAutofill();
  let signal: AbortSignal | undefined;
  if (autofill) {
    autofillController = new AbortController();
    signal = autofillController.signal;
  }
  const { error } = await createClient().auth.signInWithPasskey(
    autofill ? { options: { mediation: "conditional", signal } } : undefined,
  );
  if (!error) return { status: "ok" };
  // In autofill mode nothing was asked of the user yet, so browser-side
  // failures (wrong domain on a preview or localhost, unsupported) stay silent.
  if (autofill && isBrowserError(error)) return { status: "cancelled" };
  return toResult(error, "signIn");
}

let autofillController: AbortController | null = null;

/** End a pending autofill sign-in (when leaving /login or before another ceremony). */
export function cancelPasskeyAutofill(): void {
  autofillController?.abort();
  autofillController = null;
}

/** Register a passkey for the signed-in user on this device. */
export async function addPasskey(): Promise<PasskeyResult> {
  cancelPasskeyAutofill();
  const supabase = createClient();
  const { data, error } = await supabase.auth.registerPasskey();
  if (error) return toResult(error, "register");
  // Supabase names every new passkey "Passkey" (seen 11.12.2026); name it
  // after the device instead so the list in Profil tells passkeys apart. A
  // failure here is only cosmetic.
  const name = deviceName();
  if (data && (!data.friendly_name || data.friendly_name === DEFAULT_NAME) && name !== DEFAULT_NAME) {
    await supabase.auth.passkey.update({ passkeyId: data.id, friendlyName: name }).catch(() => undefined);
  }
  return { status: "ok" };
}

/** Passkeys of the signed-in user, newest first. Throws with a German message. */
export async function listPasskeys(): Promise<Passkey[]> {
  const { data, error } = await createClient().auth.passkey.list();
  if (error || !data) throw new Error("Passkeys konnten nicht geladen werden.");
  return data
    .map((p) => ({
      id: p.id,
      name: p.friendly_name?.trim() || DEFAULT_NAME,
      createdAt: p.created_at,
      lastUsedAt: p.last_used_at ?? null,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Remove a passkey from the account. The copy on the device stays in its
 * password manager until the user deletes it there; signing in with it then
 * fails with ERROR_TEXTS.invalid. Throws with a German message.
 */
export async function removePasskey(id: string): Promise<void> {
  const { error } = await createClient().auth.passkey.delete({ passkeyId: id });
  if (error) throw new Error("Entfernen hat nicht geklappt. Bitte nochmals versuchen.");
}

/** Short device label from the user agent, e.g. "iPhone" or "Mac". */
function deviceName(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Macintosh/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows";
  if (/Linux/.test(ua)) return "Linux";
  return DEFAULT_NAME;
}

function isBrowserError(error: unknown): boolean {
  const { code, message } = error as { code?: unknown; message?: unknown };
  return (typeof code === "string" && code.startsWith("ERROR_")) || message === "Browser does not support WebAuthn";
}

/**
 * Map an error from supabase-js to a result. Two kinds arrive: WebAuthnError
 * from the browser ceremony (code `ERROR_…`, the DOMException as `cause`) and
 * AuthError from the server (code like `webauthn_challenge_expired`).
 */
function toResult(error: unknown, during: "signIn" | "register"): PasskeyResult {
  const { code, message, status, cause } = error as {
    code?: unknown;
    message?: unknown;
    status?: unknown;
    cause?: { name?: unknown };
  };
  const text = typeof message === "string" ? message : "";

  if (code === "ERROR_CEREMONY_ABORTED") return { status: "cancelled" };
  if (code === "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY" && cause?.name === "NotAllowedError") {
    return { status: "cancelled" };
  }
  if (code === "ERROR_INVALID_DOMAIN" || code === "ERROR_INVALID_RP_ID") {
    return { status: "error", message: ERROR_TEXTS.domain };
  }
  if (code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
    return { status: "error", message: ERROR_TEXTS.duplicate };
  }
  if (typeof code === "string" && code.startsWith("ERROR_")) {
    return { status: "error", message: ERROR_TEXTS.generic };
  }

  // The challenge ran out, or the server already cleaned it up.
  if (code === "webauthn_challenge_expired" || code === "webauthn_challenge_not_found") {
    return { status: "expired" };
  }
  if (code === "over_request_rate_limit" || status === 429) {
    return { status: "error", message: ERROR_TEXTS.rateLimit };
  }
  if (text === "Browser does not support WebAuthn") {
    return { status: "error", message: ERROR_TEXTS.unsupported };
  }
  // At sign-in, the server does not know the credential (removed from the
  // account) or rejects it. Checked against the hosted project on 11.12.2026:
  // an unknown credential answers 400 `webauthn_verification_failed`.
  if (during === "signIn" && (code === "webauthn_verification_failed" || code === "invalid_credentials")) {
    return { status: "error", message: ERROR_TEXTS.invalid };
  }
  return { status: "error", message: ERROR_TEXTS.generic };
}
