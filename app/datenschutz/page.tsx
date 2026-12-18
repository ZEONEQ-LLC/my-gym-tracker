// Public page (reachable signed in and out, see lib/supabase/proxy.ts).
// Describes the actual data flows: Supabase (database + auth), Vercel
// (hosting, functions in fra1), auth cookies only, no tracking. Update the
// text and LEGAL_UPDATED whenever one of them changes.

import type { Metadata } from "next";
import { LegalScreen } from "@/components/legal/legal-screen";
import {
  LegalSection,
  LegalUpdated,
  OperatorBlock,
  OperatorEmail,
} from "@/components/legal/legal-parts";
import { LEGAL_UPDATED, legalOperator } from "@/lib/legal";

export const metadata: Metadata = { title: "Datenschutz" };

export default function DatenschutzPage() {
  const op = legalOperator();
  return (
    <LegalScreen title="Datenschutz">
      <LegalSection title="Verantwortlich">
        <p>Verantwortlich für die Bearbeitung deiner Daten in der Web-App Gym Tracker ist:</p>
        <OperatorBlock op={op} />
      </LegalSection>

      <LegalSection title="Welche Daten bearbeitet werden">
        <ul>
          <li>
            <b className="text-ink">Konto:</b> deine E-Mail-Adresse und dein Passwort. Das Passwort wird nur
            verschlüsselt (als Hash) gespeichert.
          </li>
          <li>
            <b className="text-ink">Passkeys:</b> Richtest du einen Passkey ein, werden sein öffentlicher Schlüssel,
            eine Kennung, ein Name (z. B. «iPhone»), technische Angaben zum Passkey (etwa Art des Geräts oder
            Passwortmanagers, ein Nutzungszähler und ob er zwischen deinen Geräten synchronisiert wird) sowie die
            Zeitpunkte von Erstellung und letzter Nutzung gespeichert. Der private Schlüssel, Fingerabdruck,
            Gesichtsbild und Gerätecode bleiben auf deinem Gerät oder in dessen Passwortmanager; die App erhält
            sie nie.
          </li>
          <li>
            <b className="text-ink">Deine Einträge:</b> Übungen, Varianten und ihre Einstellungen, Trainings
            (Datum, Sätze, Wiederholungen, Gewichte, Notizen), Fotos, die du zu einer Übung hinzufügst, und dein
            Profil (Name, Ziel, Aufwärmen, Farbe, Avatar aus der Auswahl der App).
          </li>
          <li>
            <b className="text-ink">Technische Daten:</b> Beim Aufruf der App verarbeiten die Dienstleister
            technisch nötige Angaben wie IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browser in Protokollen.
          </li>
        </ul>
        <p>
          Für ein Konto sind nur E-Mail-Adresse und Passwort nötig, alle anderen Angaben sind freiwillig.
          Trainingsdaten können Rückschlüsse auf deine körperliche Verfassung zulassen. Sie werden nur verwendet,
          um sie dir anzuzeigen.
        </p>
      </LegalSection>

      <LegalSection title="Zweck">
        <p>
          Die Daten dienen nur dazu, die App bereitzustellen: dich anzumelden, deine Einträge zu speichern und dir
          Verlauf und Statistik zu zeigen. Die technischen Protokolle dienen dem sicheren und stabilen Betrieb, etwa
          um Störungen und Angriffe zu erkennen.
        </p>
        <p>
          Es gibt keine Werbung, kein Tracking, keine Analyse-Werkzeuge und keine automatisierten Einzelentscheide.
          Daten werden weder verkauft noch für andere Zwecke ausgewertet.
        </p>
      </LegalSection>

      <LegalSection title="Rechtsgrundlagen (für Personen in der EU)">
        <p>
          Konto und Einträge werden bearbeitet, um dir die App wie vereinbart bereitzustellen (Art. 6 Abs. 1 lit. b
          DSGVO). Die technischen Protokolle beruhen auf dem berechtigten Interesse an einem sicheren und stabilen
          Betrieb (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Die App setzt nur die Cookies, die für die Anmeldung nötig sind. Es gibt keine Cookies von Dritten.
          Schriften werden vom eigenen Server geladen, nicht von Google.
        </p>
      </LegalSection>

      <LegalSection title="Dienstleister und Bekanntgabe ins Ausland">
        <ul>
          <li>
            <b className="text-ink">Supabase Inc., USA:</b> Datenbank und Anmeldung. Die Daten liegen in
            Rechenzentren von Amazon Web Services.
          </li>
          <li>
            <b className="text-ink">Vercel Inc., USA:</b> Betrieb der App. Die Serverfunktionen laufen in Frankfurt
            (Deutschland), statische Dateien liefert ein weltweites Netz aus.
          </li>
        </ul>
        <p>
          Beide Unternehmen haben ihren Sitz in den USA, ein Zugriff von dort ist deshalb möglich. Die Bekanntgabe
          stützt sich auf die Datenschutzvereinbarungen der Anbieter mit den Standardvertragsklauseln der
          EU-Kommission, die der EDÖB anerkennt.
        </p>
      </LegalSection>

      <LegalSection title="Aufbewahrung und Löschung">
        <p>
          Deine Daten bleiben gespeichert, solange dein Konto besteht. Unter Profil → «Konto löschen» löschst du
          dein Konto und alle Einträge sofort und endgültig. Einzelne Passkeys entfernst du unter Profil →
          «Passkeys». Protokolle der Dienstleister werden nach kurzer Zeit
          gelöscht, in der Regel innert weniger Tage; allfällige Sicherungen nach deren Fristen.
        </p>
      </LegalSection>

      <LegalSection title="Sicherheit">
        <p>
          Verbindungen sind verschlüsselt (HTTPS). In der Datenbank kann nur dein eigenes Konto deine Einträge
          lesen und ändern.
        </p>
      </LegalSection>

      <LegalSection title="Deine Rechte">
        <p>
          Du kannst Auskunft über deine Daten verlangen, sie berichtigen, löschen oder in einem gängigen Format
          herausverlangen. Das meiste kannst du direkt in der App ändern oder löschen. Für alles andere genügt
          eine E-Mail an <OperatorEmail op={op} />. Du erhältst innert 30 Tagen eine Antwort. Damit niemand fremde
          Daten erhält, kann nachgefragt werden, ob die Anfrage wirklich von dir kommt.
        </p>
        <p>
          Du kannst dich beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB) beschweren.
          Wohnst du in der EU, hast du die Rechte nach der DSGVO, auch auf Einschränkung der Bearbeitung und
          Widerspruch, und kannst dich an die Aufsichtsbehörde deines Landes wenden.
        </p>
      </LegalSection>

      <LegalSection title="Änderungen">
        <p>
          Diese Erklärung wird angepasst, wenn sich die App oder das Recht ändert. Es gilt die hier veröffentlichte
          Fassung.
        </p>
      </LegalSection>

      <LegalUpdated date={LEGAL_UPDATED} />
    </LegalScreen>
  );
}
