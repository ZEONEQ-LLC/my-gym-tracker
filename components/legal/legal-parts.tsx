// Building blocks for the legal pages (server components, no state). Spacing
// comes from gaps: the gt reset sets margins of h2 and p to 0.

import type { LegalOperator } from "@/lib/legal";

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-2">
      <h2 className="title">{title}</h2>
      <div className="flex flex-col gap-2 [&_li]:ml-4 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </section>
  );
}

/** Name, address and e-mail of the operator, or a notice while they are not set. */
export function OperatorBlock({ op }: { op: LegalOperator | null }) {
  if (!op) return <p>Angaben folgen.</p>;
  return (
    <address className="not-italic">
      <span className="font-semibold">{op.name}</span>
      {op.addressLines.map((l) => (
        <span key={l} className="block">
          {l}
        </span>
      ))}
      <span className="block">
        E-Mail: <OperatorEmail op={op} />
      </span>
      {op.representative ? <span className="block">Vertreten durch: {op.representative}</span> : null}
      {op.uid ? <span className="block">UID: {op.uid}</span> : null}
    </address>
  );
}

export function OperatorEmail({ op }: { op: LegalOperator | null }) {
  if (!op) return <>die im Impressum genannte Adresse</>;
  return (
    <a href={`mailto:${op.email}`} className="gt-textlink">
      {op.email}
    </a>
  );
}

export function LegalUpdated({ date }: { date: string }) {
  return <p className="caption gt-dim pt-2">Stand: {date}</p>;
}
