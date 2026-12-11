// Public page (see lib/supabase/proxy.ts). The confirmation e-mail links here;
// the button posts the token to /auth/confirm. Opening the link alone changes
// nothing (see app/auth/confirm/route.ts for why).

import type { Metadata } from "next";
import Link from "next/link";
import { CONFIRM_NEXT_PATHS, CONFIRM_OTP_TYPES } from "@/lib/supabase/auth-messages";

export const metadata: Metadata = { title: "E-Mail bestätigen" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BestaetigenPage({ searchParams }: Props) {
  const params = await searchParams;
  const tokenHash = typeof params.token_hash === "string" ? params.token_hash : "";
  const type = typeof params.type === "string" ? params.type : "";
  const next = typeof params.next === "string" && CONFIRM_NEXT_PATHS.includes(params.next) ? params.next : "/";
  const valid = tokenHash.length > 0 && CONFIRM_OTP_TYPES.includes(type);

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-[22px]">
      <div className="animate-in">
        <div className="fs-13 font-semibold tracking-[0.3px] text-accent">Gym Tracker</div>
        <h1 className="mt-1 fs-30 font-extrabold tracking-[-0.8px] text-ink">E-Mail bestätigen</h1>

        {valid ? (
          <>
            <p className="mt-1 fs-13.5 leading-snug text-ink-2">
              Tippe auf den Button, um dein Konto zu aktivieren. Danach bist du angemeldet.
            </p>
            <form method="post" action="/auth/confirm" className="mt-7">
              <input type="hidden" name="token_hash" value={tokenHash} />
              <input type="hidden" name="type" value={type} />
              <input type="hidden" name="next" value={next} />
              <button type="submit" className="h-[50px] w-full rounded-[14px] bg-accent fs-15 font-bold text-white">
                E-Mail bestätigen
              </button>
            </form>
            <p className="mt-4 text-center fs-12.5 leading-snug text-ink-2">
              Du hast dich nicht registriert? Dann schliesse diese Seite einfach.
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
