// Public landing page. Signed-out visitors of "/" see it there (rewrite in
// lib/supabase/proxy.ts); the address bar keeps "/".

import type { Metadata } from "next";
import { LandingPage } from "@/components/gt/landing";
import { legalOperator } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Gym Tracker: Geräte, Einstellungen und Gewichte merken",
  description:
    "Trag ein, wie ein Gerät eingestellt war und wie viel Gewicht du genommen hast. Beim nächsten Training liest du es ab. Kostenlos.",
  alternates: { canonical: "/" },
};

export default function WelcomePage() {
  return <LandingPage signupHref="/registrieren" loginHref="/login" owner={legalOperator()?.name} />;
}
