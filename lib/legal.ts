// Operator details for Impressum and Datenschutz. They come from env vars set
// in Vercel (Production and Preview), because the repo is public and must not
// contain real addresses. Not NEXT_PUBLIC_: only server components read them.
// The pages are prerendered, so a changed value needs a redeploy.

export type LegalOperator = {
  name: string;
  /** Address lines (the env value separates them with commas). */
  addressLines: string[];
  email: string;
  /** Swiss company id (CHE-…), optional. */
  uid: string | null;
  /** Person(s) authorised to represent the company, optional. */
  representative: string | null;
};

/** The operator, or null while any required value is missing. */
export function legalOperator(): LegalOperator | null {
  const name = (process.env.LEGAL_OPERATOR_NAME || "").trim();
  const address = (process.env.LEGAL_OPERATOR_ADDRESS || "").trim();
  const email = (process.env.LEGAL_CONTACT_EMAIL || "").trim();
  const uid = (process.env.LEGAL_OPERATOR_UID || "").trim();
  const representative = (process.env.LEGAL_OPERATOR_REPRESENTATIVE || "").trim();
  if (!name || !address || !email) return null;
  return {
    name,
    addressLines: address
      .split(/,|\n/)
      .map((l) => l.trim())
      .filter(Boolean),
    email,
    uid: uid || null,
    representative: representative || null,
  };
}

/** Date shown as «Stand» on both pages; update it with every text change. */
export const LEGAL_UPDATED = "11. Dezember 2026";
