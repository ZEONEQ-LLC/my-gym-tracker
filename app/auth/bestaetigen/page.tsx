// Public page (see lib/supabase/proxy.ts). Confirmation and password-reset
// e-mails link here; the button posts the token to /auth/confirm. Opening the link alone changes
// nothing (see app/auth/confirm/route.ts for why).

import type { Metadata } from "next";
import Link from "next/link";
import { CONFIRM_OTP_TYPES } from "@/lib/supabase/auth-messages";

export const metadata: Metadata = { title: "Bestätigen" };

const TEXTS = {
  confirm: {
    title: "E-Mail bestätigen",
    intro: "Tippe auf den Button, um dein Konto zu aktivieren. Danach bist du angemeldet.",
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
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-[22px]">
      <div className="animate-in">
        <div className="fs-13 font-semibold tracking-[0.3px] text-accent">Gym Tracker</div>
        <h1 className="mt-1 fs-30 font-extrabold tracking-[-0.8px] text-ink">{text.title}</h1>

        {valid ? (
          <>
            <p className="mt-1 fs-13.5 leading-snug text-ink-2">{text.intro}</p>
            <form method="post" action="/auth/confirm" className="mt-7">
              <input type="hidden" name="token_hash" value={tokenHash} />
              <input type="hidden" name="type" value={type} />
              <button type="submit" className="h-[50px] w-full rounded-[14px] bg-accent fs-15 font-bold text-white">
                {text.button}
              </button>
            </form>
            <p className="mt-4 text-center fs-12.5 leading-snug text-ink-2">
              {text.notMe}
            </p>
          </>
        ) : (
          <p className="mt-1 fs-13.5 leading-snug text-ink-2">
            Dieser Link ist unvollständig. Öffne ihn direkt aus der E-Mail oder{" "}
            <Link href="/login" className="font-semibold text-accent">
              melde dich an
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
