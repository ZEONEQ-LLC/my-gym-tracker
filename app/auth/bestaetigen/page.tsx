// Public page (see lib/supabase/proxy.ts). Confirmation and password-reset
// e-mails link here; the button posts the token to /auth/confirm. Opening
// the link alone changes nothing (see app/auth/confirm/route.ts for why).

import type { Metadata } from "next";
import Link from "next/link";
import { AuthHead, AuthScreen } from "@/components/auth/auth-screen";
import { Button } from "@/components/gt/controls";
import { CONFIRM_OTP_TYPES } from "@/lib/supabase/auth-messages";

export const metadata: Metadata = { title: "Bestätigen" };

const TEXTS = {
  confirm: {
    title: "E-Mail bestätigen",
    // Links from e-mails open in the browser, not in the installed app.
    intro:
      "Tippe auf den Button, um dein Konto zu aktivieren. Danach bist du hier im Browser angemeldet. Hast du die App schon auf dem Homescreen, melde dich danach auch dort an.",
    button: "E-Mail bestätigen",
    notMe: "Du hast dich nicht registriert? Dann schliesse diese Seite einfach.",
  },
  recovery: {
    title: "Neues Passwort",
    intro: "Tippe auf den Button, um ein neues Passwort zu wählen.",
    button: "Weiter",
    notMe: "Du hast keinen Link angefordert? Dann schliesse diese Seite einfach, dein Passwort bleibt unverändert.",
  },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BestaetigenPage({ searchParams }: Props) {
  const params = await searchParams;
  const tokenHash = typeof params.token_hash === "string" ? params.token_hash : "";
  const type = typeof params.type === "string" ? params.type : "";
  const valid = tokenHash.length > 0 && CONFIRM_OTP_TYPES.includes(type);
  const text = type === "recovery" ? TEXTS.recovery : TEXTS.confirm;

  return (
    <AuthScreen>
      <AuthHead title={text.title}>
        <p className="text gt-dim">
          {valid ? (
            text.intro
          ) : (
            <>
              Dieser Link ist unvollständig. Öffne ihn direkt aus der E-Mail oder{" "}
              <Link href="/login" className="gt-textlink">
                melde dich an
              </Link>
              .
            </>
          )}
        </p>
      </AuthHead>

      {valid ? (
        <>
          <form method="post" action="/auth/confirm" className="gt-auth__form">
            <input type="hidden" name="token_hash" value={tokenHash} />
            <input type="hidden" name="type" value={type} />
            <Button type="submit" block size="lg">
              {text.button}
            </Button>
          </form>
          <p className="caption">{text.notMe}</p>
        </>
      ) : null}
    </AuthScreen>
  );
}
