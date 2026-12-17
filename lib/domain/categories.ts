// Categories (the list groups). Stored as free text in exercises.category, so
// there is no migration and no rewrite of existing rows: the 7 anatomical
// categories come first, any other category in use (e.g. the former
// «Beine & Rumpf» / «Oberkörper», or one typed in by the user) follows.

import type { Exercise } from "./types";

/** The given categories, in list order. Not too fine, by body region. */
export const CATEGORIES = ["Schultern & Nacken", "Brust", "Rücken", "Arme", "Bauch", "Beine & Gesäss", "Ganzkörper"] as const;

/** For an exercise without category (the database default as well). */
export const FALLBACK_CATEGORY = "Weitere";

/** Tidy text: one Unicode form, single spaces, « & » between words. */
const tidy = (s: string) => s.normalize("NFC").trim().replace(/\s*&\s*/g, " & ").replace(/\s+/g, " ");
/** For comparing only: also ignores case and ß/ss (Swiss spelling «Gesäss»). */
const fold = (s: string) => tidy(s).toLocaleLowerCase("de-CH").replace(/ß/g, "ss");

/** Typed category → the known spelling when it matches apart from case, spaces and ß/ss, else the tidied text. */
export function canonicalCategory(raw: string, known: readonly string[] = CATEGORIES): string {
  const text = tidy(raw);
  const f = fold(text);
  return known.find((k) => fold(k) === f) ?? text;
}

/** The category an exercise is listed under: one of the 7 in their spelling, its own one, or «Weitere» when empty. */
export function categoryOf(ex: Pick<Exercise, "group">): string {
  return canonicalCategory(ex.group ?? "") || FALLBACK_CATEGORY;
}

/** The 7 in fixed order, then every other category in use, in the order the exercises were created. */
export function groupOrder(exercises: Pick<Exercise, "group">[]): string[] {
  const order: string[] = [...CATEGORIES];
  for (const ex of exercises) {
    const c = categoryOf(ex);
    if (!order.includes(c)) order.push(c);
  }
  return order;
}
