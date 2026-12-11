"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { TextField } from "@/components/ui/fields";
import { SectionLabel } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import {
  CONFIRM_NOTICES,
  MIN_PASSWORD_LENGTH,
  confirmRedirectUrl,
  germanAuthError,
  type ConfirmNotice,
} from "@/lib/supabase/auth-messages";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // Login failed because the e-mail is not confirmed yet → offer a new link.
  const [unconfirmed, setUnconfirmed] = useState(false);
  // Hides the notice from /auth/confirm once the user does something.
  const [touched, setTouched] = useState(false);

  const canSubmit = email.trim().length > 0 && password.length > 0 && !loading;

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
            {mode === "login" ? "Anmelden" : "Registrieren"}
          </h1>
          <p className="mt-1 fs-13.5 leading-snug text-ink-2">
            {mode === "login"
              ? "Melde dich an, um deine Übungen und Trainings zu sehen."
              : "Erstelle ein Konto, um deine Trainings zu speichern."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <SectionLabel className="mb-2">E-Mail</SectionLabel>
            <TextField
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="du@beispiel.ch"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <SectionLabel className="mb-2">Passwort</SectionLabel>
            <TextField
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder={mode === "login" ? "Dein Passwort" : `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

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
            {loading ? "Bitte warten …" : mode === "login" ? "Anmelden" : "Konto erstellen"}
          </button>
        </form>

        <div className="mt-5 text-center fs-13.5 text-ink-2">
          {mode === "login" ? (
            <>
              Noch kein Konto?{" "}
              <button type="button" onClick={() => switchMode("register")} className="font-bold text-accent">
                Registrieren
              </button>
            </>
          ) : (
            <>
              Schon ein Konto?{" "}
              <button type="button" onClick={() => switchMode("login")} className="font-bold text-accent">
                Anmelden
              </button>
            </>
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
  if (param !== "ok" && param !== "fehler") return null;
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
