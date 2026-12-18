// Storage-agnostic data access. Every method is async and scoped by `userId`
// (the signed-in Supabase user). The active backend is SupabaseRepository; the
// factory in ./index.ts is the only place that chooses it. Mutations return the
// full updated GymData, which the query layer writes straight into its cache.

import type { AvatarKey } from "@/lib/domain/avatars";
import { Exercise, GymData, HistoryEntry, Profile } from "@/lib/domain/types";

export interface GymRepository {
  load(userId: string): Promise<GymData>;

  /** Create or update an exercise (settings edits, photo, new exercise). */
  upsertExercise(userId: string, exercise: Exercise): Promise<GymData>;

  /** Hard delete — only allowed while the exercise has no logged trainings. */
  deleteExercise(userId: string, exerciseId: string): Promise<GymData>;

  /** Archive (hide from the list, keep history) or restore an exercise. */
  setExerciseArchived(userId: string, exerciseId: string, archived: boolean): Promise<GymData>;

  /** Rename a variant: writes the updated exercise and moves its trainings to the new name. */
  renameVariant(userId: string, updated: Exercise, from: string, to: string): Promise<GymData>;

  /**
   * «Als eigene Übung»: create `created`, move the variant's trainings to it
   * (as its default variant) and write `original` without the variant.
   */
  splitVariant(userId: string, original: Exercise, created: Exercise, variant: string): Promise<GymData>;

  /** Append a logged training session to an exercise. */
  addHistoryEntry(userId: string, exerciseId: string, entry: HistoryEntry): Promise<GymData>;

  /** Overwrite a logged session (date, variant, sets, note) — matched by entry id. */
  updateHistoryEntry(userId: string, exerciseId: string, entry: HistoryEntry): Promise<GymData>;

  deleteHistoryEntry(userId: string, exerciseId: string, entryId: string): Promise<GymData>;

  /** Name, goal, warm-up. The avatar has its own method, so a missing column only breaks choosing one. */
  updateProfile(userId: string, patch: Partial<Omit<Profile, "avatar">>): Promise<GymData>;
  /** Set or clear the avatar (null). Throws with a German message. */
  setProfileAvatar(userId: string, avatar: AvatarKey | null): Promise<GymData>;

  /** Bulk replace — used for dev seed and reset. */
  replaceAll(userId: string, data: GymData): Promise<GymData>;
}
