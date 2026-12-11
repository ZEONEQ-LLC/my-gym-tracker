// Set a new password. Reached from a password-reset link (/auth/bestaetigen →
// /auth/confirm signs the user in and sends them here); gated like every app
// page, so only a signed-in user gets here. Server component only to read the
// account's e-mail for the form.

import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "./new-password-form";

export const metadata: Metadata = { title: "Neues Passwort" };

export default async function NewPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return <NewPasswordForm email={user?.email ?? null} />;
}
