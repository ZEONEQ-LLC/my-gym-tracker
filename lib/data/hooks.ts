"use client";

// React data hooks over the repository. The whole GymData lives under the query
// key ["gym", userId]; every mutation writes through the repository and pushes
// the returned fresh GymData into that user's cache. The userId comes from the
// authenticated Supabase session (useUserId) — queries stay disabled until a
// user is present, so nothing runs on the login screen.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AvatarKey } from "@/lib/domain/avatars";
import { Exercise, GymData, HistoryEntry, Profile } from "@/lib/domain/types";
import { deleteOwnAccount } from "@/lib/supabase/account";
import {
  addPasskey,
  listPasskeys,
  passkeysAvailable,
  removePasskey,
  type PasskeyResult,
} from "@/lib/supabase/passkeys";
import { useUserId } from "@/lib/supabase/use-user";
import { getRepository } from "./index";

function gymKey(userId: string | null) {
  return ["gym", userId] as const;
}

export function useGymData() {
  const userId = useUserId();
  return useQuery({
    queryKey: gymKey(userId),
    queryFn: () => getRepository().load(userId as string),
    enabled: !!userId,
  });
}

function useGymMutation<TArgs extends unknown[]>(
  userId: string | null,
  fn: (...args: TArgs) => Promise<GymData>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: TArgs) => fn(...vars),
    onSuccess: (data) => qc.setQueryData(gymKey(userId), data),
  });
}

export function useUpsertExercise() {
  const userId = useUserId();
  const m = useGymMutation(userId, (ex: Exercise) =>
    getRepository().upsertExercise(userId as string, ex),
  );
  return (ex: Exercise) => m.mutateAsync([ex]);
}

export function useDeleteExercise() {
  const userId = useUserId();
  const m = useGymMutation(userId, (id: string) =>
    getRepository().deleteExercise(userId as string, id),
  );
  return (id: string) => m.mutateAsync([id]);
}

export function useSetExerciseArchived() {
  const userId = useUserId();
  const m = useGymMutation(userId, (id: string, archived: boolean) =>
    getRepository().setExerciseArchived(userId as string, id, archived),
  );
  return (id: string, archived: boolean) => m.mutateAsync([id, archived]);
}

export function useRenameVariant() {
  const userId = useUserId();
  const m = useGymMutation(userId, (updated: Exercise, from: string, to: string) =>
    getRepository().renameVariant(userId as string, updated, from, to),
  );
  return (updated: Exercise, from: string, to: string) => m.mutateAsync([updated, from, to]);
}

export function useSplitVariant() {
  const userId = useUserId();
  const m = useGymMutation(userId, (original: Exercise, created: Exercise, variant: string) =>
    getRepository().splitVariant(userId as string, original, created, variant),
  );
  return (original: Exercise, created: Exercise, variant: string) =>
    m.mutateAsync([original, created, variant]);
}

export function useAddHistoryEntry() {
  const userId = useUserId();
  const m = useGymMutation(userId, (exId: string, entry: HistoryEntry) =>
    getRepository().addHistoryEntry(userId as string, exId, entry),
  );
  return (exId: string, entry: HistoryEntry) => m.mutateAsync([exId, entry]);
}

export function useUpdateHistoryEntry() {
  const userId = useUserId();
  const m = useGymMutation(userId, (exId: string, entry: HistoryEntry) =>
    getRepository().updateHistoryEntry(userId as string, exId, entry),
  );
  return (exId: string, entry: HistoryEntry) => m.mutateAsync([exId, entry]);
}

export function useDeleteHistoryEntry() {
  const userId = useUserId();
  const m = useGymMutation(userId, (exId: string, entryId: string) =>
    getRepository().deleteHistoryEntry(userId as string, exId, entryId),
  );
  return (exId: string, entryId: string) => m.mutateAsync([exId, entryId]);
}

export function useUpdateProfile() {
  const userId = useUserId();
  const m = useGymMutation(userId, (patch: Partial<Omit<Profile, "avatar">>) =>
    getRepository().updateProfile(userId as string, patch),
  );
  return (patch: Partial<Omit<Profile, "avatar">>) => m.mutateAsync([patch]);
}

/** Set or clear the avatar. Throws with a German message; the cache stays as it was. */
export function useSetProfileAvatar() {
  const userId = useUserId();
  const m = useGymMutation(userId, (avatar: AvatarKey | null) =>
    getRepository().setProfileAvatar(userId as string, avatar),
  );
  return (avatar: AvatarKey | null) => m.mutateAsync([avatar]);
}

export function useReplaceAll() {
  const userId = useUserId();
  const m = useGymMutation(userId, (data: GymData) =>
    getRepository().replaceAll(userId as string, data),
  );
  return (data: GymData) => m.mutateAsync([data]);
}

/**
 * Drop every cached query, before signing out. The full load afterwards starts
 * empty anyway, but a page the browser restores from its back-forward cache
 * would still hold the previous user's data in memory.
 */
export function useClearCache(): () => void {
  const qc = useQueryClient();
  return () => qc.clear();
}

/** Delete the account (see lib/supabase/account.ts) and drop all cached data. */
export function useDeleteAccount() {
  const qc = useQueryClient();
  return async () => {
    await deleteOwnAccount();
    qc.removeQueries({ queryKey: ["gym"] });
    qc.removeQueries({ queryKey: ["passkeys"] });
  };
}

/**
 * Whether passkeys can be offered here (browser support + the Supabase switch,
 * see lib/supabase/passkeys.ts). False while the check runs, so the passkey UI
 * only ever appears, never disappears.
 */
export function usePasskeysAvailable(): boolean {
  const { data } = useQuery({
    queryKey: ["passkeys-available"],
    queryFn: passkeysAvailable,
    retry: 1,
    staleTime: 5 * 60_000,
  });
  return data === true;
}

function passkeysKey(userId: string | null) {
  return ["passkeys", userId] as const;
}

/** The signed-in user's passkeys (render only when usePasskeysAvailable is true). */
export function usePasskeys() {
  const userId = useUserId();
  return useQuery({
    queryKey: passkeysKey(userId),
    queryFn: listPasskeys,
    enabled: !!userId,
    // Fresh on every visit to Profil: "last used" changes with each sign-in.
    staleTime: 0,
    refetchOnMount: "always",
  });
}

/** Register a passkey on this device, then reload the list. */
export function useAddPasskey() {
  const userId = useUserId();
  const qc = useQueryClient();
  return async (): Promise<PasskeyResult> => {
    const result = await addPasskey();
    if (result.status === "ok") await qc.invalidateQueries({ queryKey: passkeysKey(userId) });
    return result;
  };
}

/** Remove a passkey from the account, then reload the list. Throws with a German message. */
export function useRemovePasskey() {
  const userId = useUserId();
  const qc = useQueryClient();
  return async (id: string): Promise<void> => {
    await removePasskey(id);
    await qc.invalidateQueries({ queryKey: passkeysKey(userId) });
  };
}
