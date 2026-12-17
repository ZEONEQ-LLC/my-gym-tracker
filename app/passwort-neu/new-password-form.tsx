"use client";

// Form of /passwort-neu (see page.tsx).

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthHead, AuthScreen } from "@/components/auth/auth-screen";
import { Button, TextField } from "@/components/gt/controls";
import { Notice } from "@/components/gt/shell";
import { usePasskeysAvailable } from "@/lib/data/hooks";
import { MIN_PASSWORD_LENGTH, germanAuthError } from "@/lib/supabase/auth-messages";
import { createClient } from "@/lib/supabase/client";

const PASSWORD_ID = "new-password";
const TO_APP_ID = "new-password-done";

/** Focus the field once its error has rendered, so a screen reader reads both. */
function focusField() {
  requestAnimationFrame(() => document.getElementById(PASSWORD_ID)?.focus());
}

/** `email` is shown so that someone who followed a foreign reset link sees
 *  whose account they are in. */
export function NewPasswordForm({ email }: { email: string | null }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Error at the field (empty or too short); `error` is Supabase's answer.
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const passkeys = usePasskeysAvailable();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setFieldError(
        password
          ? `Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.`
          : "Gib ein neues Passwort ein.",
      );
      focusField();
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
      focusField();
      return;
    }
    // A reset often follows a lost device or a foreign login: end the other
    // sessions too. A failure here doesn't undo the new password.
    await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);
    setLoading(false);
    setDone(true);
    // The submit button is gone; keep the keyboard on the page.
    requestAnimationFrame(() => document.getElementById(TO_APP_ID)?.focus());
  }

  return (
    <AuthScreen>
      <AuthHead title="Neues Passwort">
        <p className="text gt-dim">
          {done ? "Dein Passwort ist geändert." : "Wähle ein neues Passwort für dein Konto."}
        </p>
        {email ? (
          <p className="text gt-dim">
            Konto: <b>{email}</b>
          </p>
        ) : null}
      </AuthHead>

      {done ? (
        <>
          <Notice kind="success" title="Passwort gespeichert">
            Auf deinen anderen Geräten bist du jetzt abgemeldet.
            {passkeys
              ? " Passkeys bleiben gültig: Prüfe unter Profil → «Passkeys», ob alle von dir sind, und entferne fremde."
              : null}{" "}
            Hast du die App auf dem Homescreen, öffne sie jetzt dort und melde dich mit dem neuen Passwort an.
          </Notice>
          <Button id={TO_APP_ID} block size="lg" onClick={() => router.replace("/")}>
            Zur App
          </Button>
        </>
      ) : (
        <form onSubmit={onSubmit} noValidate className="gt-auth__form">
          <TextField
            id={PASSWORD_ID}
            label="Neues Passwort"
            type="password"
            autoComplete="new-password"
            hint={`Mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`}
            value={password}
            error={fieldError ?? undefined}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldError(null);
            }}
          />

          {error ? (
            <Notice kind="error" title="Passwort nicht gespeichert">
              {error}
            </Notice>
          ) : null}

          <Button type="submit" block size="lg" busy={loading}>
            {loading ? "Speichert" : "Passwort speichern"}
          </Button>
          <Button variant="ghost" block href="/">
            Abbrechen
          </Button>
        </form>
      )}
    </AuthScreen>
  );
}
