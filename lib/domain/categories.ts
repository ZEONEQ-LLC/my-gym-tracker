// Categories (the list groups). Stored as free text in exercises.category, so
// there is no migration and no rewrite of existing rows: the 7 anatomical
// categories come first, any other category in use (e.g. the former
// «Beine & Rumpf» / «Oberkörper», or one typed in by the user) follows.

import type { Exercise } from "./types";

/** The given categories, in list order. Not too fine, by body region. */
export const CATEGORIES = ["Schultern & Nacken", "Brust", "Rücken", "Arme", "Bauch", "Beine & Gesäss", "Ganzkörper"] as const;

/** For an exercise without category (the database default as well). */
export const FALLBACK_CATEGORY = "Weitere";

const fold = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("de-CH");

/** Typed category → the known spelling when it matches apart from case and spaces, else the trimmed text. */
export function canonicalCategory(raw: string, known: readonly string[] = CATEGORIES): string {
  const text = raw.trim().replace(/\s+/g, " ");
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
