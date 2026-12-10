// Account-level operations that are not part of GymRepository: they act on the
// auth user, return no GymData, and the localStorage repository has no accounts.

import { createClient } from "./client";

/**
 * Delete the signed-in user's account and all its data (migration
 * 20261210180000_delete_own_account.sql), then end the local session. Throws an
 * Error with a German message.
 */
export async function deleteOwnAccount(): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    // PGRST202: the function does not exist yet (migration not applied).
    throw new Error(
      error.code === "PGRST202"
        ? "Konto löschen ist noch nicht eingerichtet (Datenbank-Update fehlt)."
        : "Löschen hat nicht geklappt. Bitte nochmals versuchen.",
    );
  }
  // The account is gone at this point, so nothing below may report a failure.
  // The server-side session went with the user; only clear local cookies. If
  // that fails, the proxy's getUser() finds no user and redirects to /login.
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // ignore
  }
}
