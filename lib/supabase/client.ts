// Supabase browser client (Client Components). Uses the @supabase/ssr browser
// helper so auth state is read from/written to cookies, shared with the server
// client. Safe to call on every render — createBrowserClient is memoized
// internally per (url, key).

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

export function createClient() {
  return createBrowserClient(
    SUPABASE_URL,
    SUPABASE_KEY,
  );
}
