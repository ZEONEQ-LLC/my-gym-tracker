// localStorage implementation of GymRepository. Persists the whole GymData blob
// under a single key (matching the prototype's `gymtracker_v1`) and runs the
// migration on every load. All mutations are read-modify-write on that blob.
//
// Note: `userId` is accepted for interface parity but, since localStorage is
// inherently single-user/single-device, it is not used to scope the key today.

import type { AvatarKey } from "@/lib/domain/avatars";
import { migrate } from "@/lib/domain/migrate";
import { DEFAULT_VARIANT, emptyData, Exercise, GymData, HistoryEntry, Profile } from "@/lib/domain/types";
import { GymRepository } from "./repository";

const STORAGE_KEY = "gymtracker_v1";

function read(): GymData {
  if (typeof window === "undefined") return emptyData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return migrate(JSON.parse(raw));
  } catch {
    return emptyData();
  }
}

function write(data: GymData): GymData {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // quota / serialization errors are swallowed (matches prototype)
    }
  }
  return data;
}

export class LocalStorageRepository implements GymRepository {
  async load(): Promise<GymData> {
    return read();
  }

  async upsertExercise(_userId: string, exercise: Exercise): Promise<GymData> {
    const data = read();
    const idx = data.exercises.findIndex((e) => e.id === exercise.id);
    const exercises = data.exercises.slice();
    if (idx >= 0) exercises[idx] = exercise;
    else exercises.push(exercise);
    return write({ ...data, exercises });
  }

  async deleteExercise(_userId: string, exerciseId: string): Promise<GymData> {
    const data = read();
    return write({
      ...data,
      exercises: data.exercises.filter((e) => e.id !== exerciseId),
    });
  }

  async renameVariant(_userId: string, updated: Exercise, from: string, to: string): Promise<GymData> {
    const data = read();
    const exercises = data.exercises.map((e) =>
      e.id === updated.id
        ? { ...updated, history: e.history.map((h) => (h.variant === from ? { ...h, variant: to } : h)) }
        : e,
    );
    return write({ ...data, exercises });
  }

  async splitVariant(_userId: string, original: Exercise, created: Exercise, variant: string): Promise<GymData> {
    const data = read();
    const source = data.exercises.find((e) => e.id === original.id);
    const moved = (source?.history || []).filter((h) => h.variant === variant);
    const exercises = data.exercises.map((e) =>
      e.id === original.id ? { ...original, history: e.history.filter((h) => h.variant !== variant) } : e,
    );
    exercises.push({ ...created, history: moved.map((h) => ({ ...h, variant: DEFAULT_VARIANT })) });
    return write({ ...data, exercises });
  }

  async setExerciseArchived(_userId: string, exerciseId: string, archived: boolean): Promise<GymData> {
    const data = read();
    const exercises = data.exercises.map((e) =>
      e.id === exerciseId ? { ...e, archivedAt: archived ? new Date().toISOString() : null } : e,
    );
    return write({ ...data, exercises });
  }

  async addHistoryEntry(_userId: string, exerciseId: string, entry: HistoryEntry): Promise<GymData> {
    const data = read();
    const exercises = data.exercises.map((e) =>
      e.id === exerciseId ? { ...e, history: [...(e.history || []), entry] } : e,
    );
    return write({ ...data, exercises });
  }

  async updateHistoryEntry(_userId: string, exerciseId: string, entry: HistoryEntry): Promise<GymData> {
    const data = read();
    const exercises = data.exercises.map((e) =>
      e.id === exerciseId
        ? { ...e, history: (e.history || []).map((h) => (h.id === entry.id ? entry : h)) }
        : e,
    );
    return write({ ...data, exercises });
  }

  async deleteHistoryEntry(_userId: string, exerciseId: string, entryId: string): Promise<GymData> {
    const data = read();
    const exercises = data.exercises.map((e) =>
      e.id === exerciseId ? { ...e, history: (e.history || []).filter((h) => h.id !== entryId) } : e,
    );
    return write({ ...data, exercises });
  }

  async updateProfile(_userId: string, patch: Partial<Omit<Profile, "avatar">>): Promise<GymData> {
    const data = read();
    return write({ ...data, profile: { ...data.profile, ...patch } });
  }

  async setProfileAvatar(_userId: string, avatar: AvatarKey | null): Promise<GymData> {
    const data = read();
    return write({ ...data, profile: { ...data.profile, avatar } });
  }

  async replaceAll(_userId: string, data: GymData): Promise<GymData> {
    return write(data);
  }
}
