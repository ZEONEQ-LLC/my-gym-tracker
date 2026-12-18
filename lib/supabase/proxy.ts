// Session refresh + route gating for the Next.js proxy (proxy.ts).
//
// On every matched request it binds a Supabase server client to the request/
// response cookies and calls getUser() (refreshes an expired token and writes
// the new cookies onto the response). It then gates routes:
//   • no user on /                           → landing page (rewrite to /willkommen)
//   • no user, not on /login or an open page → redirect to /login
//   • signed-in user on /login, /registrieren → redirect to /
//   • open pages (/impressum, /datenschutz,
//     /auth/confirm, /auth/bestaetigen)       → never redirected
//
// Lock-out safety:
//   • /login is NEVER redirected away when signed out, so the sign-in screen is
//     always reachable.
//   • Exact path match only: anything not listed stays gated (fails closed).
//   • static assets / images are excluded by the matcher in proxy.ts.
//   • redirect responses copy the freshly-set auth cookies, so a token refresh
//     is never lost across the redirect.
//
// Redirect targets: the absolute URL built from request.nextUrl is turned into
// a relative Location by Next (server/web/adapter.js, same-host redirects), so
// a forged Host header or container port mapping can't change where it points
// (audit finding 20).

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/** Only for signed-out users; signed-in users are sent to the app. */
const AUTH_PATHS = ["/login", "/registrieren"];
/** Reachable signed in and signed out: legal pages linked from /login, and the
 *  confirmation e-mail flow (/auth/confirm sets the session itself). */
const OPEN_PATHS = ["/willkommen", "/impressum", "/datenschutz", "/auth/confirm", "/auth/bestaetigen"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: do not run code between createServerClient and getUser() —
  // misordering can cause hard-to-debug random logouts.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAuthPage = AUTH_PATHS.includes(path);
  const isOpen = OPEN_PATHS.includes(path);

  // Signed-out visitors of "/" get the landing page, without a redirect. The
  // installed app starts at "/?app" (app/manifest.ts) and goes straight to the
  // sign-in: whoever opens it from the home screen already has an account.
  if (!user && path === "/" && !request.nextUrl.searchParams.has("app")) {
    return rewriteKeepingCookies(request, response, "/willkommen");
  }
  if (!user && !isAuthPage && !isOpen) {
    return redirectKeepingCookies(request, response, "/login");
  }
  if (user && isAuthPage) {
    return redirectKeepingCookies(request, response, "/");
  }

  return response;
}

/** Redirect to `pathname` while preserving any cookies set on `from`. */
function redirectKeepingCookies(request: NextRequest, from: NextResponse, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

/** Show `pathname` under the requested address, keeping cookies set on `from`. */
function rewriteKeepingCookies(request: NextRequest, from: NextResponse, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  const rewrite = NextResponse.rewrite(url, { request });
  from.cookies.getAll().forEach((cookie) => rewrite.cookies.set(cookie));
  return rewrite;
}
