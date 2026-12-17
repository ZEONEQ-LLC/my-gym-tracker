// Date helpers — direct ports of the prototype's date logic.
// All dates are local ISO strings 'YYYY-MM-DD'.

export function todayISO(): string {
  const d = new Date();
  return isoOf(d);
}

export function isoOf(d: Date): string {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

export function parseD(iso: string): Date {
  return new Date(iso + "T00:00:00");
}

/** Relative label: Heute / Gestern / vor N Tagen / vor 1 Woche / vor N Wochen. */
export function fmtRel(iso: string): string {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((t.getTime() - parseD(iso).getTime()) / 86400000);
  if (diff <= 0) return "Heute";
  if (diff === 1) return "Gestern";
  if (diff < 7) return "vor " + diff + " Tagen";
  if (diff < 14) return "vor 1 Woche";
  return "vor " + Math.floor(diff / 7) + " Wochen";
}

export function fmtDate(iso: string): string {
  return parseD(iso).toLocaleDateString("de-CH", { day: "numeric", month: "long" });
}

/** Full date for the training detail, e.g. "Sonntag, 9. November 2026". */
export function fmtDateLong(iso: string): string {
  return parseD(iso).toLocaleDateString("de-CH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function fmtDay(iso: string): string {
  return String(parseD(iso).getDate());
}

export function fmtMon(iso: string): string {
  return parseD(iso)
    .toLocaleDateString("de-CH", { month: "short" })
    .replace(".", "");
}

/** Bar label, e.g. "7.5.". */
export function fmtBarLabel(iso: string): string {
  const d = parseD(iso);
  return d.getDate() + "." + (d.getMonth() + 1) + ".";
}

/** Full month name, e.g. "Juni". */
export function fmtMonLong(iso: string): string {
  return parseD(iso).toLocaleDateString("de-CH", { month: "long" });
}

/** Monday-based start of the week containing `iso`, at 00:00 local. */
export function weekStart(iso: string): Date {
  const d = parseD(iso);
  const off = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - off);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function todayMidnight(): Date {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
}

/** ISO 8601 calendar week of a local date: weeks start on Monday, week 1 holds the year's first Thursday (so 31.12. can be week 1 and 1.1. week 53). */
export function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  return Math.ceil(((t.getTime() - yearStart) / 86400000 + 1) / 7);
}
