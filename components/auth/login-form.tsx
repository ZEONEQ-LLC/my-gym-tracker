"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { TextField } from "@/components/ui/fields";
import { SectionLabel } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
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
  register: "Erstelle ein Konto, um deine Trainings zu speichern.",
  reset: "Wir schicken dir einen Link, mit dem du ein neues Passwort wählst.",
};
const SUBMIT_LABELS: Record<Mode, string> = {
  login: "Anmelden",
  register: "Konto erstellen",
  reset: "Link senden",
};

/** Sign-in, sign-up and password reset in one form. /login and /registrieren
 *  only differ in the mode they start with. */
export function LoginForm({ initialMode }: { initialMode: "login" | "register" }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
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
          setInfo(null);
          setError(result.message);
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

  async function passkeyLogin() {
    setLoading(true);
    setError(null);
    setInfo(null);
    setUnconfirmed(false);
    setTouched(true);
    let result = await signInWithPasskey();
    if (result.status === "expired") result = await signInWithPasskey();
    if (result.status === "ok") {
      router.replace("/");
      router.refresh();
      return;
    }
    setLoading(false);
    setAutofillRound((n) => n + 1);
    if (result.status === "error") setError(result.message);
    else if (result.status === "cancelled") {
      setInfo("Kein Passkey verwendet. Noch keinen eingerichtet? Melde dich mit Passwort an und füge ihn unter Profil hinzu.");
    } else setError("Das hat zu lange gedauert. Bitte nochmals versuchen.");
  }

  const canSubmit = email.trim().length > 0 && (mode === "reset" || password.length > 0) && !loading;

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
    setUnconfirmed(false);
    setTouched(true);
  }

  async function resendConfirmation() {
    if (!email.trim()) {
      setError("Bitte gib deine E-Mail-Adresse ein.");
      return;
    }
    setLoading(true);
    setError(null);
    setInfo(null);
    const { error } = await createClient().auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: confirmRedirectUrl() },
    });
    setLoading(false);
    if (error) {
      setError(germanAuthError(error.message));
      return;
    }
    setUnconfirmed(false);
    setInfo("Wir haben dir eine neue E-Mail geschickt. Bestätige sie und melde dich dann an.");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setInfo(null);
    setUnconfirmed(false);
    setTouched(true);
    if (mode === "register" && password.length < MIN_PASSWORD_LENGTH) {
      setError(`Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.`);
      return;
    }
    setLoading(true);
    const supabase = createClient();

    if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: recoveryRedirectUrl(),
      });
      setLoading(false);
      if (error) {
        setError(germanAuthError(error.message));
        return;
      }
      // Same answer whether or not an account exists (no enumeration).
      setInfo("Falls es ein Konto mit dieser E-Mail gibt, haben wir dir einen Link für ein neues Passwort geschickt.");
      return;
    }

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setError(germanAuthError(error.message));
        setUnconfirmed(error.code === "email_not_confirmed");
        setLoading(false);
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
      setError(germanAuthError(error.message));
      setLoading(false);
      return;
    }
    // If email confirmation is enabled, no session is returned yet.
    if (!data.session) {
      // Supabase answers the same way for an address that already has an account
      // (no enumeration), so the text covers both cases.
      setInfo(
        "Fast geschafft! Wir haben dir eine E-Mail zur Bestätigung geschickt. Bestätige sie und melde dich dann an. Hast du schon ein Konto, melde dich direkt an.",
      );
      setMode("login");
      setLoading(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-[22px]">
      <div className="animate-in">
        <div className="mb-7">
          <div className="fs-13 font-semibold tracking-[0.3px] text-accent">Gym Tracker</div>
          <h1 className="mt-1 fs-30 font-extrabold tracking-[-0.8px] text-ink">
            {TITLES[mode]}
          </h1>
          <p className="mt-1 fs-13.5 leading-snug text-ink-2">{INTROS[mode]}</p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <SectionLabel className="mb-2">E-Mail</SectionLabel>
            <TextField
              type="email"
              autoComplete={mode === "login" ? "username webauthn" : "email"}
              inputMode="email"
              placeholder="du@beispiel.ch"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {mode !== "reset" ? (
            <div>
              <SectionLabel className="mb-2">Passwort</SectionLabel>
              <TextField
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder={mode === "login" ? "Dein Passwort" : `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "login" ? (
                <button
                  type="button"
                  onClick={() => switchMode("reset")}
                  className="mt-2 fs-13 font-semibold text-accent"
                >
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

          {error ? (
            <div
              className="rounded-[12px] px-3.5 py-3 fs-13.5 leading-snug"
              style={{ color: "#b0473b", background: "#f7e9e6" }}
              role="alert"
            >
              {error}
              {unconfirmed ? (
                <button
                  type="button"
                  onClick={resendConfirmation}
                  disabled={loading}
                  className="mt-2 block font-bold underline underline-offset-2"
                >
                  Bestätigungs-E-Mail erneut senden
                </button>
              ) : null}
            </div>
          ) : null}

          {info ? (
            <div className="rounded-[12px] bg-accent-soft px-3.5 py-3 fs-13.5 leading-snug text-accent" role="status">
              {info}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={!canSubmit}
            className={cn(
              "mt-1 h-[50px] w-full rounded-[14px] fs-15 font-bold text-white transition-colors",
              canSubmit ? "bg-accent" : "bg-[#cfd2cf]",
            )}
          >
            {loading ? "Bitte warten …" : SUBMIT_LABELS[mode]}
          </button>
        </form>

        {mode === "login" && passkeys ? (
          <>
            <div className="my-4 flex items-center gap-3 fs-12.5 text-muted">
              <span className="h-px flex-1 bg-line" />
              oder
              <span className="h-px flex-1 bg-line" />
            </div>
            <button
              type="button"
              onClick={passkeyLogin}
              disabled={loading}
              className="h-[50px] w-full rounded-[14px] border border-line fs-15 font-bold text-ink"
            >
              Mit Passkey anmelden
            </button>
          </>
        ) : null}

        <div className="mt-5 text-center fs-13.5 text-ink-2">
          {mode === "login" ? (
            <>
              Noch kein Konto?{" "}
              <button type="button" onClick={() => switchMode("register")} className="font-bold text-accent">
                Konto erstellen
              </button>
            </>
          ) : mode === "register" ? (
            <>
              Schon ein Konto?{" "}
              <button type="button" onClick={() => switchMode("login")} className="font-bold text-accent">
                Anmelden
              </button>
            </>
          ) : (
            <button type="button" onClick={() => switchMode("login")} className="font-bold text-accent">
              Zurück zur Anmeldung
            </button>
          )}
        </div>

        {mode === "register" ? (
          <p className="mt-4 text-center fs-12.5 leading-snug text-ink-2">
            Mit der Registrierung gilt die{" "}
            <Link href="/datenschutz" className="font-semibold text-accent">
              Datenschutzerklärung
            </Link>
            .
          </p>
        ) : null}

        <nav className="mt-8 flex justify-center gap-4 fs-12.5 text-muted">
          <Link href="/datenschutz">Datenschutz</Link>
          <Link href="/impressum">Impressum</Link>
        </nav>
      </div>
    </div>
  );
}

/** Notice from /auth/confirm (?bestaetigung=ok|fehler). Own component inside
 *  <Suspense>, so the rest of /login stays prerendered. */
function ConfirmNoticeBox() {
  const param = useSearchParams().get("bestaetigung");
  if (param !== "ok" && param !== "fehler" && param !== "browser") return null;
  const notice = CONFIRM_NOTICES[param satisfies ConfirmNotice];
  return notice.kind === "error" ? (
    <div
      className="rounded-[12px] px-3.5 py-3 fs-13.5 leading-snug"
      style={{ color: "#b0473b", background: "#f7e9e6" }}
      role="alert"
    >
      {notice.text}
    </div>
  ) : (
    <div className="rounded-[12px] bg-accent-soft px-3.5 py-3 fs-13.5 leading-snug text-accent" role="status">
      {notice.text}
    </div>
  );
}
