"use client";

// The avatar button in the Profil top and its Sheet «Avatar wählen». A tap on a
// motif saves at once (three states: normal, «Sichert», Notice with retry; the
// Sheet stays open on failure). Before the migration the column is missing and
// the Notice says so; everything else on Profil keeps working.

import { useState } from "react";
import { Avatar, AvatarPicker } from "@/components/gt/avatar";
import { AVATAR_ART } from "@/components/gt/avatar-data";
import { Icon } from "@/components/gt/controls";
import { Notice, Sheet } from "@/components/gt/shell";
import { useSetProfileAvatar } from "@/lib/data/hooks";
import { AVATAR_MIGRATION_MISSING, type AvatarKey, isAvatarKey } from "@/lib/domain/avatars";
import { vmAvatar, vmAvatarOptions } from "@/lib/domain/selectors";
import type { Profile } from "@/lib/domain/types";

// Compile-time guard: every catalogue key needs a drawing.
const ART_FOR_EVERY_KEY: Record<AvatarKey, unknown> = AVATAR_ART;
void ART_FOR_EVERY_KEY;

type Pending = { key: AvatarKey | null } | null;

export function AvatarChoice({ profile }: { profile: Profile }) {
  const setAvatar = useSetProfileAvatar();
  const vm = vmAvatar(profile);
  const choices = vmAvatarOptions(profile);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [failed, setFailed] = useState<{ key: AvatarKey | null; text: string } | null>(null);

  async function choose(raw: string | null) {
    if (pending) return;
    const key = raw === null || isAvatarKey(raw) ? raw : null;
    if (key === choices.value) {
      setOpen(false);
      return;
    }
    setPending({ key });
    setFailed(null);
    try {
      await setAvatar(key);
      setOpen(false);
    } catch (e) {
      const missing = e instanceof Error && e.message === AVATAR_MIGRATION_MISSING;
      setFailed({
        key,
        text: missing
          ? "Das Datenbank-Update dafür fehlt noch. Dein Profil bleibt, wie es ist."
          : "Keine Verbindung. Dein bisheriger Avatar bleibt.",
      });
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <button
        type="button"
        className="gt-avatar-btn"
        aria-label={vm.label ? `Avatar wählen, jetzt: ${vm.label}` : "Avatar wählen, noch keiner"}
        onClick={() => {
          setFailed(null);
          setOpen(true);
        }}
      >
        <Avatar motif={vm.key} size={64} />
        <span className="gt-avatar-btn__edit" aria-hidden>
          <Icon name="bearbeiten" size={14} />
        </span>
      </button>
      <Sheet
        open={open}
        title="Avatar wählen"
        aside={pending ? <span className="label" role="status">Sichert</span> : null}
        onClose={() => (pending ? undefined : setOpen(false))}
      >
        <div className="gt-profile__sheet">
          {failed ? (
            <Notice kind="error" title="Avatar nicht gesichert" action="Nochmals versuchen" onAction={() => void choose(failed.key)}>
              {failed.text}
            </Notice>
          ) : null}
          <AvatarPicker
            label="Avatar"
            options={choices.options}
            value={choices.value}
            onChange={(k) => void choose(k)}
            busy={!!pending}
            busyKey={pending?.key}
          />
        </div>
      </Sheet>
    </>
  );
}
