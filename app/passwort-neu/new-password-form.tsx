"use client";

// Form of /passwort-neu (see page.tsx).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/ui/fields";
import { SectionLabel } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { usePasskeysAvailable } from "@/lib/data/hooks";
import { MIN_PASSWORD_LENGTH, germanAuthError } from "@/lib/supabase/auth-messages";
import { createClient } from "@/lib/supabase/client";

/** `email` is shown so that someone who followed a foreign reset link sees
 *  whose account they are in. */
export function NewPasswordForm({ email }: { email: string | null }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const passkeys = usePasskeysAvailable();

  const canSubmit = password.length > 0 && !loading;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.`);
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setLoading(false);
      setError(
        error.code === "reauthentication_needed"
          ? "Dafür braucht es einen frischen Link: Fordere auf der Anmeldeseite über «Passwort vergessen?» einen neuen an."
          : germanAuthError(error.message),
      );
      return;
    }
    // A reset often follows a lost device or a foreign login: end the other
    // sessions too. A failure here doesn't undo the new password.
    await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);
    setLoading(false);
    setDone(true);
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-[22px]">
      <div className="animate-in">
        <div className="mb-7">
          <div className="fs-13 font-semibold tracking-[0.3px] text-accent">Gym Tracker</div>
          <h1 className="mt-1 fs-30 font-extrabold tracking-[-0.8px] text-ink">Neues Passwort</h1>
          <p className="mt-1 fs-13.5 leading-snug text-ink-2">
            {done ? "Dein Passwort ist geändert." : "Wähle ein neues Passwort für dein Konto."}
          </p>
          {email ? (
            <p className="mt-2 fs-13.5 leading-snug text-ink-2">
              Konto: <span className="font-semibold text-ink">{email}</span>
            </p>
          ) : null}
        </div>

        {done ? (
          <>
            <div className="mb-4 rounded-[12px] bg-accent-soft px-3.5 py-3 fs-13.5 leading-snug text-accent" role="status">
              Auf deinen anderen Geräten bist du jetzt abgemeldet.
              {passkeys
                ? " Passkeys bleiben gültig: Prüfe unter Profil → «Passkeys», ob alle von dir sind, und entferne fremde."
                : null}
            </div>
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="h-[50px] w-full rounded-[14px] bg-accent fs-15 font-bold text-white"
            >
              Zur App
            </button>
          </>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div>
              <SectionLabel className="mb-2">Neues Passwort</SectionLabel>
              <TextField
                type="password"
                autoComplete="new-password"
                placeholder={`Mindestens ${MIN_PASSWORD_LENGTH} Zeichen`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error ? (
              <div
                className="rounded-[12px] px-3.5 py-3 fs-13.5 leading-snug"
                style={{ color: "#b0473b", background: "#f7e9e6" }}
                role="alert"
              >
                {error}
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
              {loading ? "Bitte warten …" : "Passwort speichern"}
            </button>

            <Link href="/" className="mt-1 text-center fs-13.5 font-semibold text-accent">
              Abbrechen
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
