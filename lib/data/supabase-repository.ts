// Supabase implementation of GymRepository.
//
// Mapping (DB column ↔ domain field):
//   exercises.category ↔ group, target_sets ↔ targetSets, target_reps ↔ targetReps
//   exercises.settings (jsonb) ↔ settings, exercises.variants (text[]) ↔ variants
//   history_entries.exercise_id ↔ exerciseId, .sets (jsonb) ↔ sets, .date (date) ↔ date
//
// RLS scopes every row to auth.uid(), so reads are already user-bound; we still
// pass user_id on writes (required by the insert/update WITH CHECK policies) and
// filter reads by it defensively. Mutations re-load the full GymData so the
// query cache always holds a consistent snapshot (same contract as the old
// localStorage repo).

import { AVATAR_MIGRATION_MISSING, type AvatarKey, isAvatarKey } from "@/lib/domain/avatars";
import { DEFAULT_VARIANT, emptyProfile, Exercise, GymData, HistoryEntry, Profile } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/client";
import { GymRepository } from "./repository";

type Settings = Exercise["settings"];

// jsonb sorts object keys (by length, then bytes), so the order of the
// properties is stored next to them: { "": { [variant]: [names in order] } }.
// "" can never be a variant name, rows without it still load, and an older
// build just keeps it (it spreads the settings and never shows unknown keys).
// Limit: JS objects put whole-number names («1») first, whatever the order says.
const ORDER_KEY = "";
type SettingsColumn = Record<string, unknown>;

type ExerciseRow = {
  user_id: string;
  id: string;
  name: string;
  category: string;
  photo: string | null;
  variants: string[] | null;
  target_sets: number;
  target_reps: number;
  settings: SettingsColumn | null;
  note: string | null;
  archived_at?: string | null;
  created_at?: string;
};

type HistoryRow = {
  user_id: string;
  id: string;
  exercise_id: string;
  date: string;
  variant: string;
  sets: { reps: number; weight: number }[] | null;
  note: string | null;
};

type ProfileRow = {
  user_id: string;
  name: string;
  goal: string;
  warmup: string;
  accent: Profile["accent"];
  /** Missing until migration 20261217120000_profile_avatar.sql has run. */
  avatar?: string | null;
};

function rowToHistory(r: HistoryRow): HistoryEntry {
  return {
    id: r.id,
    date: r.date,
    variant: r.variant,
    sets: r.sets ?? [],
    note: r.note ?? "",
  };
}

function columnToSettings(column: SettingsColumn | null): Settings {
  const { [ORDER_KEY]: order, ...settings } = (column ?? {}) as Settings & { [ORDER_KEY]?: unknown };
  if (!order || typeof order !== "object") return settings;
  return Object.fromEntries(
    Object.entries(settings).map(([variant, params]) => {
      const names = (order as Record<string, unknown>)[variant];
      if (!Array.isArray(names) || !params) return [variant, params];
      // Names the order doesn't know (saved by an older build) follow at the end.
      const sorted = [...names.filter((n) => Object.hasOwn(params, n)), ...Object.keys(params)];
      return [variant, Object.fromEntries(sorted.map((n) => [n, params[n]]))];
    }),
  );
}

function settingsToColumn(settings: Settings): SettingsColumn {
  const order = Object.fromEntries(Object.entries(settings).map(([variant, params]) => [variant, Object.keys(params ?? {})]));
  return { ...settings, [ORDER_KEY]: order };
}

function rowToExercise(r: ExerciseRow, history: HistoryEntry[]): Exercise {
  return {
    id: r.id,
    name: r.name,
    group: r.category,
    photo: r.photo ?? null,
    variants: r.variants && r.variants.length ? r.variants : null,
    targetSets: r.target_sets,
    targetReps: r.target_reps,
    settings: columnToSettings(r.settings),
    note: r.note ?? "",
    archivedAt: r.archived_at ?? null,
    history,
  };
}

// archived_at is deliberately not written here: archiving has its own method,
// so a settings save can never un-archive an exercise by accident.
function exerciseToRow(userId: string, ex: Exercise): ExerciseRow {
  return {
    user_id: userId,
    id: ex.id,
    name: ex.name,
    category: ex.group,
    photo: ex.photo,
    variants: ex.variants,
    target_sets: ex.targetSets,
    target_reps: ex.targetReps,
    settings: settingsToColumn(ex.settings),
    note: ex.note,
  };
}

function historyToRow(userId: string, exerciseId: string, e: HistoryEntry): HistoryRow {
  return {
    user_id: userId,
    id: e.id,
    exercise_id: exerciseId,
    date: e.date,
    variant: e.variant,
    sets: e.sets,
    note: e.note,
  };
}

// Without avatar on purpose: replaceAll (demo data, reset) must work before the
// avatar migration and must keep the user's avatar.
function profileToRow(userId: string, p: Profile): ProfileRow {
  return { user_id: userId, name: p.name, goal: p.goal, warmup: p.warmup, accent: p.accent };
}

export class SupabaseRepository implements GymRepository {
  private client() {
    return createClient();
  }

  async load(userId: string): Promise<GymData> {
    const supabase = this.client();
    const [profileRes, exercisesRes, historyRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("exercises").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
      supabase.from("history_entries").select("*").eq("user_id", userId),
    ]);

    if (exercisesRes.error) throw exercisesRes.error;
    if (historyRes.error) throw historyRes.error;
    if (profileRes.error) throw profileRes.error;

    const historyByExercise = new Map<string, HistoryEntry[]>();
    for (const row of (historyRes.data ?? []) as HistoryRow[]) {
      const list = historyByExercise.get(row.exercise_id) ?? [];
      list.push(rowToHistory(row));
      historyByExercise.set(row.exercise_id, list);
    }

    const exercises = ((exercisesRes.data ?? []) as ExerciseRow[]).map((r) =>
      rowToExercise(r, historyByExercise.get(r.id) ?? []),
    );

    const profileRow = profileRes.data as ProfileRow | null;
    const profile: Profile = profileRow
      ? {
          name: profileRow.name ?? "",
          goal: profileRow.goal ?? "",
          warmup: profileRow.warmup ?? "",
          accent: profileRow.accent ?? "Emerald",
          avatar: profileRow.avatar ?? null,
        }
      : emptyProfile();

    return { exercises, profile };
  }

  async upsertExercise(userId: string, exercise: Exercise): Promise<GymData> {
    const supabase = this.client();
    // Only the exercise row is written here; history is owned by the *HistoryEntry methods.
    const { error } = await supabase.from("exercises").upsert(exerciseToRow(userId, exercise));
    if (error) throw error;
    return this.load(userId);
  }

  async deleteExercise(userId: string, exerciseId: string): Promise<GymData> {
    const supabase = this.client();
    // Guard: exercises with trainings are archived, never deleted (their
    // history would cascade away). The UI only offers delete when empty.
    const { count, error: countError } = await supabase
      .from("history_entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("exercise_id", exerciseId);
    if (countError) throw countError;
    if (count) throw new Error("Übungen mit Trainings lassen sich nur archivieren.");
    const { error } = await supabase
      .from("exercises")
      .delete()
      .eq("user_id", userId)
      .eq("id", exerciseId);
    if (error) throw error;
    return this.load(userId);
  }

  async setExerciseArchived(userId: string, exerciseId: string, archived: boolean): Promise<GymData> {
    const supabase = this.client();
    const { data, error } = await supabase
      .from("exercises")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("user_id", userId)
      .eq("id", exerciseId)
      .select("id");
    if (error) {
      // Column missing = migration 20261210120000_exercise_archive.sql not applied yet.
      if (error.code === "PGRST204" || /archived_at/.test(error.message)) {
        throw new Error("Archivieren ist noch nicht eingerichtet (Datenbank-Update fehlt).");
      }
      throw error;
    }
    if (!data?.length) throw new Error("Übung nicht gefunden.");
    return this.load(userId);
  }

  // Variant edits are two or three requests, not one transaction. Each step is
  // idempotent and trainings move before the exercise row is written, so a
  // retry of the same action repairs a half-done run: the training update then
  // matches no rows and the exercise row is written. For rename, the UI allows
  // renaming a variant without trainings onto the archived name the trainings
  // already carry (variantNameError, needed after a reload); for split, the
  // cache is unchanged after a failure, so the retry gets the same id and the
  // new exercise is upserted. After a reload a failed split can leave an extra,
  // empty exercise behind, which the user can delete; no training is lost.
  async renameVariant(userId: string, updated: Exercise, from: string, to: string): Promise<GymData> {
    const supabase = this.client();
    const hist = await supabase
      .from("history_entries")
      .update({ variant: to })
      .eq("user_id", userId)
      .eq("exercise_id", updated.id)
      .eq("variant", from);
    if (hist.error) throw hist.error;
    const ex = await supabase.from("exercises").upsert(exerciseToRow(userId, updated));
    if (ex.error) throw ex.error;
    return this.load(userId);
  }

  async splitVariant(userId: string, original: Exercise, created: Exercise, variant: string): Promise<GymData> {
    const supabase = this.client();
    const ins = await supabase.from("exercises").upsert(exerciseToRow(userId, created));
    if (ins.error) throw ins.error;
    const hist = await supabase
      .from("history_entries")
      .update({ exercise_id: created.id, variant: DEFAULT_VARIANT })
      .eq("user_id", userId)
      .eq("exercise_id", original.id)
      .eq("variant", variant);
    if (hist.error) throw hist.error;
    const ex = await supabase.from("exercises").upsert(exerciseToRow(userId, original));
    if (ex.error) throw ex.error;
    return this.load(userId);
  }

  async addHistoryEntry(userId: string, exerciseId: string, entry: HistoryEntry): Promise<GymData> {
    const supabase = this.client();
    const { error } = await supabase
      .from("history_entries")
      .insert(historyToRow(userId, exerciseId, entry));
    if (error) throw error;
    return this.load(userId);
  }

  async updateHistoryEntry(userId: string, exerciseId: string, entry: HistoryEntry): Promise<GymData> {
    const supabase = this.client();
    const { user_id, id, exercise_id, ...fields } = historyToRow(userId, exerciseId, entry);
    // .select() so an update that matched no row (deleted elsewhere) surfaces
    // as an error instead of silently succeeding.
    const { data, error } = await supabase
      .from("history_entries")
      .update(fields)
      .eq("user_id", user_id)
      .eq("exercise_id", exercise_id)
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data?.length) throw new Error("Training nicht gefunden.");
    return this.load(userId);
  }

  async deleteHistoryEntry(userId: string, exerciseId: string, entryId: string): Promise<GymData> {
    const supabase = this.client();
    const { error } = await supabase
      .from("history_entries")
      .delete()
      .eq("user_id", userId)
      .eq("exercise_id", exerciseId)
      .eq("id", entryId);
    if (error) throw error;
    return this.load(userId);
  }

  async updateProfile(userId: string, patch: Partial<Omit<Profile, "avatar">>): Promise<GymData> {
    const supabase = this.client();
    const { error } = await supabase
      .from("profiles")
      .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" });
    if (error) throw error;
    return this.load(userId);
  }

  async setProfileAvatar(userId: string, avatar: AvatarKey | null): Promise<GymData> {
    if (avatar !== null && !isAvatarKey(avatar)) throw new Error("Diesen Avatar gibt es nicht.");
    const supabase = this.client();
    // Upsert, so a missing profile row is created (load() falls back to emptyProfile()).
    const { error } = await supabase.from("profiles").upsert({ user_id: userId, avatar }, { onConflict: "user_id" });
    if (error) {
      // 23514: the format check (profiles_avatar_format) refused the key.
      if (error.code === "23514") throw new Error("Diesen Avatar gibt es nicht.");
      // Column missing = migration 20261217120000_profile_avatar.sql not applied yet.
      if (error.code === "PGRST204" || error.code === "42703") throw new Error(AVATAR_MIGRATION_MISSING);
      throw error;
    }
    return this.load(userId);
  }

  async replaceAll(userId: string, data: GymData): Promise<GymData> {
    const supabase = this.client();

    // Wipe existing exercises (history cascades) and write the new set.
    const del = await supabase.from("exercises").delete().eq("user_id", userId);
    if (del.error) throw del.error;

    const prof = await supabase
      .from("profiles")
      .upsert(profileToRow(userId, data.profile), { onConflict: "user_id" });
    if (prof.error) throw prof.error;

    if (data.exercises.length) {
      const exRows = data.exercises.map((ex) => exerciseToRow(userId, ex));
      const exIns = await supabase.from("exercises").insert(exRows);
      if (exIns.error) throw exIns.error;

      const histRows = data.exercises.flatMap((ex) =>
        ex.history.map((e) => historyToRow(userId, ex.id, e)),
      );
      if (histRows.length) {
        const histIns = await supabase.from("history_entries").insert(histRows);
        if (histIns.error) throw histIns.error;
      }
    }

    return this.load(userId);
  }
}
