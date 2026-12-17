"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AuthHead, AuthScreen } from "@/components/auth/auth-screen";
import { Button, TextField } from "@/components/gt/controls";
import { Notice } from "@/components/gt/shell";
import { useStandalone } from "@/components/layout/use-standalone";
import { usePasskeysAvailable } from "@/lib/data/hooks";
import {
  CONFIRM_NOTICES,
  MIN_PASSWORD_LENGTH,
  confirmRedirectUrl,
  recoveryRedirectUrl,
  germanAuthError,
  type ConfirmNotice,
} from "@/lib/supabase/auth-messages";
import { createClient } from "@/lib/supabase/client";
import { autofillSupported, cancelPasskeyAutofill, signInWithPasskey } from "@/lib/supabase/passkeys";

type Mode = "login" | "register" | "reset";

const TITLES: Record<Mode, string> = {
  login: "Anmelden",
  register: "Konto erstellen",
  reset: "Passwort vergessen",
};
const INTROS: Record<Mode, string> = {
  login: "Melde dich an, um deine Übungen und Trainings zu sehen.",
  register: "Damit du deine Einstellungen und Trainings auf Handy und Computer hast. Kostenlos.",
  reset: "Wir schicken dir einen Link, mit dem du ein neues Passwort wählst.",
};
const SUBMIT_LABELS: Record<Mode, string> = {
  login: "Anmelden",
  register: "Konto erstellen",
  reset: "Link senden",
};
const BUSY_LABELS: Record<Mode, string> = {
  login: "Meldet an",
  register: "Erstellt Konto",
  reset: "Sendet Link",
};
/** Title of the Notice when Supabase refuses the request. */
const FAILED: Record<Mode, string> = {
  login: "Nicht angemeldet",
  register: "Konto nicht erstellt",
  reset: "Link nicht gesendet",
};
/** Address shown for each mode. Changed with replaceState, so the form (and the typed e-mail) stays. */
const PATHS: Record<Mode, string> = { login: "/login", register: "/registrieren", reset: "/login" };

const EMAIL_ID = "auth-email";
const PASSWORD_ID = "auth-password";

type Message = { kind: "info" | "success" | "error"; title: string; text?: string };
type FieldErrors = { email?: string; password?: string };

/** Error for the e-mail field, or undefined when it can be sent. */
function emailError(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return "Gib deine E-Mail-Adresse ein.";
  if (!trimmed.includes("@")) return "Bitte gib eine gültige E-Mail-Adresse ein.";
  return undefined;
}

/** Focus a field once the error under it has rendered, so a screen reader reads both. */
function focusField(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

/** Sign-in, sign-up and password reset in one form. /login and /registrieren
 *  only differ in the mode they start with. */
export function LoginForm({ initialMode }: { initialMode: "login" | "register" }) {
  const router = useRouter();
  const installed = useStandalone();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  // Own state, so the submit button doesn't claim to sign in while a link is resent.
  const [resending, setResending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<Message | null>(null);
  // Login failed because the e-mail is not confirmed yet → offer a new link.
  const [unconfirmed, setUnconfirmed] = useState(false);
  // Hides the notice from /auth/confirm once the user does something.
  const [touched, setTouched] = useState(false);
  const passkeys = usePasskeysAvailable();
  // Bumped after a passkey-button attempt, which cancels the autofill request,
  // so the effect below starts a new one.
  const [autofillRound, setAutofillRound] = useState(0);

  // Offer passkeys in the e-mail field's autofill. Runs once passkeys are known
  // to be available; ends when the page unmounts.
  useEffect(() => {
    if (!passkeys) return;
    let active = true;
    async function listen() {
      if (!(await autofillSupported())) return;
      // A few rounds at most, so a server that keeps answering "expired" can't loop.
      for (let round = 0; round < 3 && active; round++) {
        const result = await signInWithPasskey({ autofill: true });
        if (!active) return;
        if (result.status === "ok") {
          router.replace("/");
          router.refresh();
          return;
        }
        if (result.status === "error") {
          setTouched(true);
          setMessage({ kind: "error", title: "Nicht angemeldet", text: result.message });
          return;
        }
        if (result.status === "cancelled") return;
        // expired: the suggestion stayed open longer than the server challenge; start a new one.
      }
    }
    listen();
    return () => {
      active = false;
      cancelPasskeyAutofill();
    };
  }, [passkeys, autofillRound, router]);

  function clearFeedback() {
    setMessage(null);
    setUnconfirmed(false);
    setFieldErrors({});
    setTouched(true);
  }

  async function passkeyLogin() {
    if (loading || resending) return;
    clearFeedback();
    setLoading(true);
    let result = await signInWithPasskey();
    if (result.status === "expired") result = await signInWithPasskey();
    if (result.status === "ok") {
      router.replace("/");
      router.refresh();
      return;
    }
    setLoading(false);
    setAutofillRound((n) => n + 1);
    if (result.status === "error") setMessage({ kind: "error", title: "Nicht angemeldet", text: result.message });
    else if (result.status === "cancelled") {
      setMessage({
        kind: "info",
        title: "Kein Passkey verwendet",
        text: "Noch keinen eingerichtet? Melde dich mit Passwort an und füge ihn unter Profil hinzu.",
      });
    } else
      setMessage({
        kind: "error",
        title: "Nicht angemeldet",
        text: "Das hat zu lange gedauert. Bitte nochmals versuchen.",
      });
  }

  function switchMode(next: Mode) {
    setMode(next);
    clearFeedback();
    window.history.replaceState(null, "", PATHS[next]);
  }

  /** Checks the fields before anything is sent; errors stand at the field. */
  function validate(): boolean {
    const errors: FieldErrors = { email: emailError(email) };
    if (mode === "login" && !password) errors.password = "Gib dein Passwort ein.";
    if (mode === "register" && password.length < MIN_PASSWORD_LENGTH)
      errors.password = `Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.`;
    setFieldErrors(errors);
    const first = errors.email ? EMAIL_ID : errors.password ? PASSWORD_ID : null;
    if (first) focusField(first);
    return first === null;
  }

  async function resendConfirmation() {
    if (loading || resending) return;
    const error = emailError(email);
    if (error) {
      setFieldErrors({ email: error });
      focusField(EMAIL_ID);
      return;
    }
    setResending(true);
    const { error: sendError } = await createClient().auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: confirmRedirectUrl() },
    });
    setResending(false);
    if (sendError) {
      setMessage({ kind: "error", title: "E-Mail nicht gesendet", text: germanAuthError(sendError.message) });
      return;
    }
    setUnconfirmed(false);
    setMessage({
      kind: "success",
      title: "E-Mail gesendet",
      text: "Wir haben dir eine neue E-Mail geschickt. Bestätige sie und melde dich dann an.",
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || resending) return;
    clearFeedback();
    if (!validate()) return;
    setLoading(true);
    const supabase = createClient();

    if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: recoveryRedirectUrl(),
      });
      setLoading(false);
      if (error) {
        setMessage({ kind: "error", title: FAILED.reset, text: germanAuthError(error.message) });
        focusField(EMAIL_ID);
        return;
      }
      // Same answer whether or not an account exists (no enumeration).
      setMessage({
        kind: "success",
        title: "Schau in dein Postfach",
        text: "Falls es ein Konto mit dieser E-Mail gibt, haben wir dir einen Link für ein neues Passwort geschickt.",
      });
      return;
    }

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setMessage({ kind: "error", title: FAILED.login, text: germanAuthError(error.message) });
        setUnconfirmed(error.code === "email_not_confirmed");
        setLoading(false);
        focusField(PASSWORD_ID);
        return;
      }
      router.replace("/");
      router.refresh();
      return;
    }

    // register
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: confirmRedirectUrl() },
    });
    if (error) {
      setMessage({ kind: "error", title: FAILED.register, text: germanAuthError(error.message) });
      setLoading(false);
      focusField(EMAIL_ID);
      return;
    }
    // If email confirmation is enabled, no session is returned yet.
    if (!data.session) {
      // Supabase answers the same way for an address that already has an account
      // (no enumeration), so the text covers both cases.
      setMessage({
        kind: "success",
        title: "Bestätige deine E-Mail",
        text: "Wir haben dir eine E-Mail zur Bestätigung geschickt. Bestätige sie und melde dich dann an. Hast du schon ein Konto, melde dich direkt an.",
      });
      setMode("login");
      window.history.replaceState(null, "", PATHS.login);
      setLoading(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  const passkeyButton =
    mode === "login" && passkeys ? (
      <Button variant="secondary" icon="passkey" block size="lg" onClick={passkeyLogin} disabled={loading || resending}>
        Mit Passkey anmelden
      </Button>
    ) : null;

  return (
    <AuthScreen>
      <AuthHead title={TITLES[mode]}>
        <p className="text gt-dim">{INTROS[mode]}</p>
      </AuthHead>

      {/* Installed app: the first start lands here (iPhones keep browser and app apart), so the passkey comes first. */}
      {installed ? passkeyButton : null}

      <form onSubmit={onSubmit} noValidate className="gt-auth__form">
        <TextField
          id={EMAIL_ID}
          label="E-Mail"
          type="email"
          autoComplete={mode === "login" ? "username webauthn" : "email"}
          inputMode="email"
          placeholder="du@beispiel.ch"
          value={email}
          error={fieldErrors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
          }}
        />

        {mode !== "reset" ? (
          <div className="gt-auth__field">
            <TextField
              id={PASSWORD_ID}
              label="Passwort"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              hint={mode === "register" ? `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen.` : undefined}
              value={password}
              error={fieldErrors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
              }}
            />
            {mode === "login" ? (
              <button type="button" className="gt-link label" onClick={() => switchMode("reset")}>
                Passwort vergessen?
              </button>
            ) : null}
          </div>
        ) : null}

        {!touched ? (
          <Suspense fallback={null}>
            <ConfirmNoticeBox />
          </Suspense>
        ) : null}

        {message ? (
          <Notice
            kind={message.kind}
            title={message.title}
            action={unconfirmed ? (resending ? "Sendet E-Mail" : "Bestätigungs-E-Mail erneut senden") : undefined}
            onAction={unconfirmed && !resending ? resendConfirmation : undefined}
          >
            {message.text}
          </Notice>
        ) : null}

        <Button type="submit" block size="lg" busy={loading}>
          {loading ? BUSY_LABELS[mode] : SUBMIT_LABELS[mode]}
        </Button>
      </form>

      {installed ? null : passkeyButton}

      {mode === "login" ? (
        <Button variant="ghost" block onClick={() => switchMode("register")}>
          Konto erstellen
        </Button>
      ) : mode === "register" ? (
        <Button variant="ghost" block onClick={() => switchMode("login")}>
          Ich habe schon ein Konto
        </Button>
      ) : (
        <Button variant="ghost" block onClick={() => switchMode("login")}>
          Zurück zur Anmeldung
        </Button>
      )}

      {mode === "register" ? (
        <p className="caption">
          Mit der Registrierung gilt die{" "}
          <Link href="/datenschutz" className="gt-textlink">
            Datenschutzerklärung
          </Link>
          .
        </p>
      ) : null}

      <nav className="gt-auth__legal caption" aria-label="Rechtliches">
        <Link href="/datenschutz" className="gt-link">
          Datenschutz
        </Link>
        <Link href="/impressum" className="gt-link">
          Impressum
        </Link>
      </nav>
    </AuthScreen>
  );
}

/** Notice from /auth/confirm (?bestaetigung=ok|fehler|browser). Own component inside
 *  <Suspense>, so the rest of /login stays prerendered. */
function ConfirmNoticeBox() {
  const param = useSearchParams().get("bestaetigung");
  if (param !== "ok" && param !== "fehler" && param !== "browser") return null;
  const notice = CONFIRM_NOTICES[param satisfies ConfirmNotice];
  return notice.kind === "error" ? (
    <Notice kind="error" title="Link hat nicht funktioniert">
      {notice.text}
    </Notice>
  ) : (
    <Notice kind="info" title={notice.text} />
  );
}
