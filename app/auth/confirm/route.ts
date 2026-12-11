// Landing point of Supabase e-mail links (sign-up confirmation, password
// reset). Two link formats:
//   • ?token_hash=…&type=…  (template in supabase/templates/, works on any
//     device). GET only forwards to /auth/bestaetigen, a page with a button;
//     the token is redeemed by the POST below. So link scanners (e.g. Outlook
//     Safe Links) that open the link don't use up the one-time token, and
//     nobody gets signed in into a foreign account just by opening a link.
//   • ?code=…  (Supabase default template, PKCE). Redeemed right away: it only
//     works in the browser that started the sign-up (the code verifier is in
//     its cookies), so the scanner and foreign-account cases don't apply.
// Responses are 303 with a RELATIVE Location, so the target never depends on
// the Host header or container port mapping (audit finding 20); `next` comes
// from a fixed list (PKCE) or fixed per link type (token_hash: sign-up → /,
// recovery → /passwort-neu).

import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  CONFIRM_NEXT_PATHS,
  CONFIRM_OTP_TYPES,
  NEW_PASSWORD_PATH,
  confirmTargetFor,
  type ConfirmNotice,
} from "@/lib/supabase/auth-messages";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

type PendingCookie = { name: string; value: string; options: Parameters<NextResponse["cookies"]["set"]>[2] };

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") ?? "";
  const code = params.get("code");

  if (tokenHash && CONFIRM_OTP_TYPES.includes(type)) {
    const forward = new URLSearchParams({ token_hash: tokenHash, type });
    return seeOther(`/auth/bestaetigen?${forward}`);
  }
  if (!code) return seeOther(loginWith("fehler"));

  const { supabase, pending } = supabaseWithCookies(request);
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  // Supabase only issues a code after it has verified the e-mail; a missing
  // verifier just means the link was opened in another browser. A sign-up is
  // then confirmed anyway; a password reset has to be repeated there.
  const next = allowedNext(params.get("next"));
  const target = !error
    ? next
    : error.code !== "pkce_code_verifier_not_found"
      ? loginWith("fehler")
      : loginWith(next === NEW_PASSWORD_PATH ? "browser" : "ok");
  return seeOther(target, pending);
}

/** Form on /auth/bestaetigen. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return seeOther(loginWith("fehler"));
  const form = await request.formData();
  const tokenHash = form.get("token_hash");
  const type = form.get("type");
  if (typeof tokenHash !== "string" || !tokenHash || typeof type !== "string" || !CONFIRM_OTP_TYPES.includes(type)) {
    return seeOther(loginWith("fehler"));
  }
  const { supabase, pending } = supabaseWithCookies(request);
  const { error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash });
  return seeOther(error ? loginWith("fehler") : confirmTargetFor(type), pending);
}

/** Cross-site form posts are rejected (login CSRF). Browsers send Origin on
 *  every POST; Sec-Fetch-Site where supported. */
function isSameOrigin(request: NextRequest): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function supabaseWithCookies(request: NextRequest) {
  const pending: PendingCookie[] = [];
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        pending.push(...cookiesToSet);
      },
    },
  });
  return { supabase, pending };
}

function seeOther(location: string, cookies: PendingCookie[] = []) {
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
  cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
}

function allowedNext(next: string | null): string {
  return next && CONFIRM_NEXT_PATHS.includes(next) ? next : "/";
}

function loginWith(notice: ConfirmNotice): string {
  return `/login?bestaetigung=${notice}`;
}
