// Avatars: sporty pictograms a user can pick on Profil. The profile stores only
// the key (profiles.avatar, migration 20261217120000_profile_avatar.sql); the
// drawings live in components/gt/avatar-data.ts.
//
// A key is never renamed. To retire an avatar, keep its drawing and set
// `hidden: true`, so people who chose it still see it.

export const AVATARS = [
  { key: "heben", label: "Heben" },
  { key: "kettlebell", label: "Kettlebell" },
  { key: "hantel", label: "Hantel" },
  { key: "schwimmen", label: "Schwimmen" },
  { key: "laufen", label: "Laufen" },
  { key: "velo", label: "Velo" },
  { key: "rudern", label: "Rudern" },
  { key: "klimmzug", label: "Klimmzug" },
] as const satisfies readonly { key: string; label: string; hidden?: boolean }[];

export type AvatarKey = (typeof AVATARS)[number]["key"];

/** Error text when the avatar column is missing (the UI words its Notice after it). */
export const AVATAR_MIGRATION_MISSING = "Avatare sind noch nicht eingerichtet (Datenbank-Update fehlt).";

export function isAvatarKey(k: unknown): k is AvatarKey {
  return typeof k === "string" && AVATARS.some((a) => a.key === k);
}
