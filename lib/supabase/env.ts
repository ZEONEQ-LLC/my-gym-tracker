// Supabase URL and client key, shared by browser, server, proxy and keepalive.
//
// The key: the new publishable key (`sb_publishable_…`, audit finding 19) when
// set, otherwise the legacy anon JWT key. Both are public by design; RLS
// protects the data. Once NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is set in
// Vercel (Production + Preview) and .env.local, the anon key can be removed.
// The NEXT_PUBLIC_ names must stay literal so Next inlines them in the bundle.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// A secret key in a NEXT_PUBLIC_ variable would be shipped to every browser.
// Fail the build (prerendering evaluates this module) instead of deploying it.
if (SUPABASE_KEY?.startsWith("sb_secret_")) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY enthält einen Secret Key (sb_secret_…). Nur den Publishable Key eintragen.",
  );
}
