// Pure variant-editing rules (backlog «Varianten in Übungen bearbeiten»,
// decisions of 09.12.2026). No React, no storage.
//
// An exercise's *active* variants are `ex.variants`. A variant that was removed
// but still has trainings is *archived*: it is derived from the history (a
// variant name that has entries but is no longer in `ex.variants`), so no
// extra column is needed. Its settings stay in `ex.settings` for a restore.

import { DEFAULT_VARIANT, type Exercise } from "./types";
import { slugify } from "./drafts";

export type ArchivedVariant = { name: string; sessions: number };

/** Trainings per variant name (all history, active and archived). */
export function sessionsByVariant(ex: Exercise): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of ex.history || []) counts[e.variant] = (counts[e.variant] || 0) + 1;
  return counts;
}

/** Removed variants that still have trainings, by name. */
export function archivedVariants(ex: Exercise): ArchivedVariant[] {
  if (!ex.variants) return [];
  const active = new Set(ex.variants);
  const counts = sessionsByVariant(ex);
  return Object.keys(counts)
    .filter((v) => v !== DEFAULT_VARIANT && !active.has(v))
    .sort((a, b) => a.localeCompare(b, "de"))
    .map((name) => ({ name, sessions: counts[name] }));
}

/**
 * Validation message for a new or renamed variant name, or null if valid.
 * `current` is the variant being renamed: its own name is allowed, also with
 * different capitalisation.
 *
 * Renaming a variant *without* trainings to the exact name of an archived
 * variant is allowed: it is how a half-done rename is repaired (the trainings
 * already moved, the exercise row was not written), and otherwise it simply
 * brings the archived trainings back under this variant.
 */
export function variantNameError(ex: Exercise, raw: string, current?: string): string | null {
  const name = raw.trim();
  if (!name) return "Bitte gib einen Namen ein.";
  const lower = name.toLowerCase();
  if (lower === DEFAULT_VARIANT) return "Dieser Name ist reserviert.";
  if (name === current) return null;
  if ((ex.variants || []).some((v) => v !== current && v.toLowerCase() === lower))
    return "Diese Variante gibt es schon.";
  const archived = archivedVariants(ex).find((v) => v.name.toLowerCase() === lower);
  if (archived) {
    const mergeable = current !== undefined && archived.name === name && !sessionsByVariant(ex)[current];
    if (!mergeable) return "Eine archivierte Variante heisst schon so. Hol sie zurück.";
  }
  return null;
}

/**
 * Variant names typed when creating an exercise: trimmed, without empty rows,
 * the reserved name and case-insensitive duplicates (the first spelling wins).
 */
export function cleanVariantNames(raw: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of raw) {
    const name = r.trim();
    const lower = name.toLowerCase();
    if (!name || lower === DEFAULT_VARIANT || seen.has(lower)) continue;
    seen.add(lower);
    out.push(name);
  }
  return out;
}

/** Rename in the variant list and move its settings. History is renamed by the repository. */
export function withVariantRenamed(ex: Exercise, from: string, to: string): Exercise {
  const name = to.trim();
  const settings = { ...(ex.settings || {}) };
  if (from in settings) {
    settings[name] = settings[from];
    delete settings[from];
  }
  return { ...ex, variants: (ex.variants || []).map((v) => (v === from ? name : v)), settings };
}

/** At least one variant must stay active. */
export function canRemoveVariant(ex: Exercise): boolean {
  return (ex.variants || []).length > 1;
}

/** Remove from the selection. Settings stay, so a restore brings them back. */
export function withVariantRemoved(ex: Exercise, name: string): Exercise {
  return { ...ex, variants: (ex.variants || []).filter((v) => v !== name) };
}

export function withVariantRestored(ex: Exercise, name: string): Exercise {
  const variants = ex.variants || [];
  return variants.includes(name) ? ex : { ...ex, variants: [...variants, name] };
}

/** New variant starts with a copy of the first variant's settings, like at creation. */
export function withVariantAdded(ex: Exercise, raw: string): Exercise {
  const name = raw.trim();
  const variants = ex.variants || [];
  const template = (variants[0] && ex.settings?.[variants[0]]) || {};
  return {
    ...ex,
    variants: [...variants, name],
    settings: { ...(ex.settings || {}), [name]: { ...template } },
  };
}

/** Free exercise id for a name: its slug, with a short suffix on collision. */
export function uniqueExerciseId(name: string, exercises: Exercise[], suffix = Date.now().toString(36).slice(-4)): string {
  const id = slugify(name);
  return exercises.some((e) => e.id === id) ? id + "-" + suffix : id;
}

/**
 * «Als eigene Übung»: a new exercise with the variant's settings, the same
 * photo, group, targets and note. The original loses the variant (and its
 * settings, which moved). The repository moves the variant's trainings.
 */
export function splitVariant(
  ex: Exercise,
  variant: string,
  rawName: string,
  id: string,
): { created: Exercise; original: Exercise } {
  const settings = { ...(ex.settings || {}) };
  const moved = settings[variant] || {};
  delete settings[variant];
  return {
    created: {
      id,
      name: rawName.trim(),
      group: ex.group,
      photo: ex.photo,
      variants: null,
      targetSets: ex.targetSets,
      targetReps: ex.targetReps,
      settings: { [DEFAULT_VARIANT]: { ...moved } },
      note: ex.note,
      archivedAt: null,
      history: [],
    },
    original: { ...withVariantRemoved(ex, variant), settings },
  };
}

/**
 * Variant options when editing a logged training: the active variants plus the
 * training's own variant if it was archived, so saving never moves a training
 * to another variant by accident.
 */
export function variantOptionsForEntry(ex: Exercise, entryVariant: string): string[] | null {
  if (!ex.variants) return null;
  return ex.variants.includes(entryVariant) || entryVariant === DEFAULT_VARIANT
    ? ex.variants
    : [...ex.variants, entryVariant];
}
