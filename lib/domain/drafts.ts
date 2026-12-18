// Draft builders and form helpers — ports of the prototype's draft logic.
// Drafts hold string-typed fields (raw input values); they are parsed into the
// domain model only on save.

import { canonicalCategory, categoryOf, FALLBACK_CATEGORY } from "./categories";
import { todayISO } from "./date";
import {
  DEFAULT_TARGET_REPS,
  DEFAULT_TARGET_SETS,
  DEFAULT_VARIANT,
  Exercise,
  HistoryEntry,
  SetEntry,
} from "./types";

export type SetDraft = { reps: string; weight: string };

export type LogDraft = {
  date: string;
  sets: SetDraft[];
  note: string;
};

// ---------- settings (machine properties) ----------

/** The rails a value can sit on. Everything else is typed into a text field. */
export type RailScale = "1-8" | "1-10" | "A-H";
export type ParamScale = RailScale | "text";

/**
 * One property row while editing. `scale` is fixed when the row comes into the
 * draft or is changed in its Sheet, never per render: dragging a 1–10 rail from
 * 9 to 7 must not turn it into a 1–8 rail under the finger. `id` keeps rails and
 * the Sheet's return focus stable across renames.
 */
export type ParamDraft = { id: string; name: string; value: string; scale: ParamScale };

const range = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));
export const RAIL_POSITIONS: Record<RailScale, readonly string[]> = {
  "1-8": range(8),
  "1-10": range(10),
  "A-H": ["A", "B", "C", "D", "E", "F", "G", "H"],
};

/** Which control a value gets: whole number 1–8, 9 or 10, one letter A–H, else a text field. Exact match. */
export function paramScale(value: string): ParamScale {
  if (/^[1-8]$/.test(value)) return "1-8";
  if (value === "9" || value === "10") return "1-10";
  if (/^[A-H]$/.test(value)) return "A-H";
  return "text";
}

/** Rows for a stored settings object, in its order. */
export function paramRows(settings: Record<string, string> | undefined): ParamDraft[] {
  return Object.entries(settings ?? {}).map(([name, v], i) => {
    const value = String(v ?? "");
    return { id: "p" + i, name, value, scale: paramScale(value) };
  });
}

function nextParamId(rows: ParamDraft[]): string {
  const n = rows.reduce((m, r) => Math.max(m, parseInt(r.id.slice(1), 10) + 1 || 0), 0);
  return "p" + Math.max(n, rows.length);
}

/** A rail drag or typing: the value changes, the control stays. */
export function withParamValue(rows: ParamDraft[], id: string, value: string): ParamDraft[] {
  return rows.map((r) => (r.id === id ? { ...r, value } : r));
}

/** From the Sheet: id null appends, an existing id is replaced in place. The control is chosen again only if the value changed. */
export function withParamSaved(rows: ParamDraft[], edit: { id: string | null; name: string; value: string }): ParamDraft[] {
  const name = edit.name.trim();
  const value = edit.value.trim();
  if (edit.id === null) return [...rows, { id: nextParamId(rows), name, value, scale: paramScale(value) }];
  return rows.map((r) => (r.id === edit.id ? { ...r, name, value, scale: value === r.value ? r.scale : paramScale(value) } : r));
}

export function withParamRemoved(rows: ParamDraft[], id: string): ParamDraft[] {
  return rows.filter((r) => r.id !== id);
}

/** Error for a property name, or null. A name that exists already (ignoring case) would silently overwrite the other row. */
export function paramNameError(rows: ParamDraft[], raw: string, selfId: string | null): string | null {
  const name = raw.trim().toLowerCase();
  if (!name) return "Gib der Eigenschaft einen Namen.";
  if (rows.some((r) => r.id !== selfId && r.name.trim().toLowerCase() === name)) return "Diese Eigenschaft gibt es schon.";
  return null;
}

/** Stored form: trimmed names, rows without a name dropped, the first of two equal names wins. */
export function paramsToSettings(rows: ParamDraft[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of rows) {
    const name = r.name.trim();
    if (name && !(name in out)) out[name] = r.value;
  }
  return out;
}

/** Target sets/reps from the draft: a whole number from 1, else the fallback. */
export function parseTarget(raw: string, fallback: number): number {
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? Math.max(1, n) : fallback;
}

// ---------- category ----------

/** The last chip: shows a field for an own category. */
export const CUSTOM_CATEGORY = "Eigene …";

/** choice: a chip label, CUSTOM_CATEGORY, or "" for none chosen yet. */
export type CategoryDraft = { choice: string; custom: string };

export function categoryError(d: CategoryDraft): string | null {
  return d.choice === CUSTOM_CATEGORY && !d.custom.trim() ? "Gib der Kategorie einen Namen." : null;
}

/** The category to store. None chosen → «Weitere»; a typed «brust» → «Brust». */
export function categoryFromDraft(d: CategoryDraft, known: readonly string[]): string {
  if (d.choice === CUSTOM_CATEGORY) return canonicalCategory(d.custom, known) || FALLBACK_CATEGORY;
  return d.choice || FALLBACK_CATEGORY;
}

// ---------- forms ----------

export type EditDraft = {
  rows: ParamDraft[];
  note: string;
  targetSets: string;
  targetReps: string;
  category: CategoryDraft;
};

/** One «Variante» field while creating; `id` keeps the React key stable when a row is removed. */
export type VariantRow = { id: string; name: string };

export type NewExerciseDraft = {
  name: string;
  category: CategoryDraft;
  photo: string | null;
  /** Empty: an exercise without variants. */
  variantRows: VariantRow[];
  targetSets: string;
  targetReps: string;
  paramRows: ParamDraft[];
  note: string;
};

/**
 * Variant key for an exercise given the active variant ('default' when none).
 * An unknown variant (e.g. a stale `?v=` in the URL) falls back to the first one,
 * so nothing is ever saved under a variant the exercise doesn't have.
 */
export function keyFor(ex: Exercise, activeVariant: string | null): string {
  if (!ex.variants) return DEFAULT_VARIANT;
  return activeVariant && ex.variants.includes(activeVariant) ? activeVariant : ex.variants[0];
}

/**
 * Prefill rule: sets come from the last session of that exercise/variant
 * (reps + weight); if no history, from the exercise target
 * (targetSets rows × targetReps).
 */
export function buildLogDraft(ex: Exercise, key: string): LogDraft {
  const hist = (ex.history || [])
    .filter((e) => (ex.variants ? e.variant === key : true))
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const last = hist[0];
  const ts = Math.max(1, ex.targetSets || DEFAULT_TARGET_SETS);
  const tr = ex.targetReps || DEFAULT_TARGET_REPS;
  const sets: SetDraft[] = last
    ? last.sets.map((s) => ({ reps: String(s.reps || tr), weight: String(s.weight) }))
    : Array.from({ length: ts }, () => ({ reps: String(tr), weight: "" }));
  return { date: todayISO(), sets, note: "" };
}

/** Log save is enabled once at least one set has reps > 0. */
export function logHasValidSet(draft: LogDraft): boolean {
  return draft.sets.some((s) => (parseInt(s.reps, 10) || 0) > 0);
}

/** Draft for editing an already logged session: its own date, sets and note. */
export function buildEntryDraft(entry: HistoryEntry): LogDraft {
  return {
    date: entry.date,
    sets: entry.sets.map((s) => ({ reps: String(s.reps), weight: String(s.weight) })),
    note: entry.note || "",
  };
}

/**
 * Parse the draft's sets for saving: reps as integers, weight accepting a
 * decimal comma; sets without reps are dropped.
 */
export function parseLogSets(draft: LogDraft): SetEntry[] {
  return draft.sets
    .map((s) => ({
      reps: parseInt(s.reps, 10) || 0,
      weight: parseFloat(String(s.weight).replace(",", ".")) || 0,
    }))
    .filter((s) => s.reps > 0);
}

/** Edit-settings draft for one variant: its property rows, note, targets and the exercise's category. */
export function buildEditDraft(ex: Exercise, key: string): EditDraft {
  return {
    rows: paramRows(ex.settings?.[key]),
    note: ex.note || "",
    targetSets: String(ex.targetSets || DEFAULT_TARGET_SETS),
    targetReps: String(ex.targetReps || DEFAULT_TARGET_REPS),
    category: { choice: categoryOf(ex), custom: "" },
  };
}

/**
 * The exercise with the draft applied. Other variants' settings stay (also those
 * of archived variants, for a later restore). The stored category is only
 * replaced when the user picked another one, so opening and saving never
 * rewrites «brust» to «Brust» behind their back.
 */
export function applyEditDraft(ex: Exercise, key: string, d: EditDraft, known: readonly string[]): Exercise {
  const picked = categoryFromDraft(d.category, known);
  return {
    ...ex,
    group: picked === categoryOf(ex) ? ex.group : picked,
    note: d.note,
    targetSets: parseTarget(d.targetSets, DEFAULT_TARGET_SETS),
    targetReps: parseTarget(d.targetReps, DEFAULT_TARGET_REPS),
    settings: { ...(ex.settings || {}), [key]: paramsToSettings(d.rows) },
  };
}

export function slugify(s: string): string {
  return (
    (s || "")
      .toLowerCase()
      .replace(/[äàá]/g, "a")
      .replace(/[öòó]/g, "o")
      .replace(/[üùú]/g, "u")
      .replace(/ß/g, "ss")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "uebung"
  );
}

export function newExerciseDraft(): NewExerciseDraft {
  return {
    name: "",
    category: { choice: "", custom: "" },
    photo: null,
    variantRows: [],
    targetSets: String(DEFAULT_TARGET_SETS),
    targetReps: String(DEFAULT_TARGET_REPS),
    paramRows: [],
    note: "",
  };
}

/** Errors per variant row (same texts as on the Varianten screen), or null. Empty rows are left out on save. */
/** «Varianten hinzufügen»: the first tap adds two rows (one variant alone is no choice), later taps one. */
export function withVariantRowsAdded(rows: VariantRow[]): VariantRow[] {
  const next = (k: number) => ({ id: "v" + (rows.reduce((m, r) => Math.max(m, parseInt(r.id.slice(1), 10) + 1 || 0), 0) + k), name: "" });
  return rows.length ? [...rows, next(0)] : [next(0), next(1)];
}

/**
 * One message per row. Empty rows are ignored, unless exactly one name is
 * left: a single variant is no choice, so the first empty row (or that name)
 * asks for a second one.
 */
export function newVariantRowErrors(rows: { name: string }[]): (string | null)[] {
  const seen = new Set<string>();
  const errors = rows.map((r): string | null => {
    const lower = r.name.trim().toLowerCase();
    if (!lower) return null;
    if (lower === DEFAULT_VARIANT) return "Dieser Name ist reserviert.";
    if (seen.has(lower)) return "Diese Variante gibt es schon.";
    seen.add(lower);
    return null;
  });
  if (seen.size === 1 && !errors.some(Boolean)) {
    const empty = rows.findIndex((r) => !r.name.trim());
    if (empty >= 0) errors[empty] = "Gib der zweiten Variante einen Namen.";
    else errors[rows.findIndex((r) => r.name.trim())] = "Eine Variante allein braucht es nicht. Füge eine zweite hinzu oder entferne sie.";
  }
  return errors;
}

/** The exercise to create. Every variant starts with the same settings. */
export function buildNewExercise(d: NewExerciseDraft, id: string, variants: string[], known: readonly string[]): Exercise {
  const params = paramsToSettings(d.paramRows);
  const settings: Record<string, Record<string, string>> = {};
  if (variants.length) variants.forEach((v) => (settings[v] = { ...params }));
  else settings[DEFAULT_VARIANT] = params;
  return {
    id,
    name: d.name.trim(),
    group: categoryFromDraft(d.category, known),
    photo: d.photo || null,
    variants: variants.length ? variants : null,
    targetSets: parseTarget(d.targetSets, DEFAULT_TARGET_SETS),
    targetReps: parseTarget(d.targetReps, DEFAULT_TARGET_REPS),
    settings,
    note: d.note || "",
    history: [],
  };
}
