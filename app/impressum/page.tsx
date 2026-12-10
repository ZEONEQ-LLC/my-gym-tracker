// Public page (reachable signed in and out, see lib/supabase/proxy.ts).

import type { Metadata } from "next";
import Link from "next/link";
import { LegalScreen } from "@/components/legal/legal-screen";
import { LegalSection, LegalUpdated, OperatorBlock } from "@/components/legal/legal-parts";
import { LEGAL_UPDATED, legalOperator } from "@/lib/legal";

export const metadata: Metadata = { title: "Impressum" };

export default function ImpressumPage() {
  const op = legalOperator();
  return (
    <LegalScreen title="Impressum">
      <LegalSection title="Betreiber">
        <OperatorBlock op={op} />
      </LegalSection>

      <LegalSection title="Hinweis">
        <p>
          Der Gym Tracker dient dazu, die eigenen Trainings festzuhalten. Er ersetzt keine Beratung durch eine
          Trainerin, einen Trainer oder eine Ärztin oder einen Arzt.
        </p>
        <p>
          Wie mit deinen Daten umgegangen wird, steht in der{" "}
          <Link href="/datenschutz" className="font-semibold text-accent">
            Datenschutzerklärung
          </Link>
          .
        </p>
      </LegalSection>

      <LegalUpdated date={LEGAL_UPDATED} />
    </LegalScreen>
  );
}
