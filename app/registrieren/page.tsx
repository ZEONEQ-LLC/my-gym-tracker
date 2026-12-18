// Same form as /login, opened on «Konto erstellen». Target of the landing page.

import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Konto erstellen" };

export default function SignUpPage() {
  return <LoginForm initialMode="register" />;
}
