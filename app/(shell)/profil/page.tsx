"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeleteAccount } from "@/components/profile/delete-account";
import { Passkeys } from "@/components/profile/passkeys";
import { TextArea, TextField } from "@/components/ui/fields";
import { CheckIcon } from "@/components/ui/icons";
import { Card, SectionLabel } from "@/components/ui/primitives";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useGymData, usePasskeysAvailable, useReplaceAll, useUpdateProfile } from "@/lib/data/hooks";
import { seedExercises } from "@/lib/domain/seed";
import { AccentName, emptyData } from "@/lib/domain/types";
import { ACCENTS, ACCENT_NAMES } from "@/lib/theme/accents";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/use-user";

export default function ProfilPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const updateProfile = useUpdateProfile();
  const replaceAll = useReplaceAll();
  const passkeysAvailable = usePasskeysAvailable();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (isPending || !data) {
    return (
      <div className="animate-in pt-3.5">
        <h1 className="fs-30 font-extrabold tracking-[-0.8px] text-ink">Profil</h1>
        {isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <CenteredNote>Lädt …</CenteredNote>
        )}
      </div>
    );
  }

  const { profile } = data;

  return (
    <div className="animate-in">
      <header className="pt-3.5 pb-3">
        <h1 className="fs-30 font-extrabold tracking-[-0.8px] text-ink">Profil</h1>
        <div className="mt-0.5 fs-13 text-ink-2">Deine Angaben und das Erscheinungsbild.</div>
      </header>

      <div className="flex flex-col gap-5">
        <Field label="Name">
          <TextField
            placeholder="Dein Name"
            value={profile.name}
            onChange={(e) => updateProfile({ name: e.target.value })}
          />
        </Field>

        <Field label="Ziel">
          <TextField
            placeholder="z. B. Kraftaufbau & Rücken stabilisieren"
            value={profile.goal}
            onChange={(e) => updateProfile({ goal: e.target.value })}
          />
        </Field>

        <Field label="Aufwärmen">
          <TextArea
            placeholder="Dein Aufwärm-Ablauf …"
            value={profile.warmup}
            onChange={(e) => updateProfile({ warmup: e.target.value })}
          />
        </Field>

        <Field label="Akzentfarbe">
          <div className="flex gap-3">
            {ACCENT_NAMES.map((name) => (
              <AccentSwatch
                key={name}
                name={name}
                active={profile.accent === name}
                onSelect={() => updateProfile({ accent: name })}
              />
            ))}
          </div>
        </Field>

        <Field label="Entwicklung">
          <Card className="flex flex-col gap-2 p-3">
            <button
              type="button"
              onClick={() => replaceAll({ exercises: seedExercises(), profile })}
              className="h-[44px] rounded-[12px] bg-fill fs-14 font-bold text-ink"
            >
              Beispieldaten laden
            </button>
            <button
              type="button"
              onClick={() => replaceAll({ ...emptyData(), profile })}
              className="h-[44px] rounded-[12px] fs-14 font-bold"
              style={{ color: "#b0473b", background: "#f7e9e6" }}
            >
              Alle Übungen löschen
            </button>
          </Card>
        </Field>

        {passkeysAvailable ? (
          <Field label="Passkeys">
            <Card className="p-4">
              <Passkeys />
            </Card>
          </Field>
        ) : null}

        <Field label="Konto">
          <Card className="flex flex-col gap-3 p-4">
            {user?.email ? (
              <div className="fs-13.5 text-ink-2">
                Angemeldet als <span className="font-semibold text-ink">{user.email}</span>
              </div>
            ) : null}
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="h-[44px] rounded-[12px] border border-line fs-14 font-bold text-ink"
            >
              {signingOut ? "Wird abgemeldet …" : "Abmelden"}
            </button>
            <DeleteAccount />
          </Card>
        </Field>

        <nav className="flex justify-center gap-4 pb-2 fs-12.5 text-muted">
          <Link href="/datenschutz">Datenschutz</Link>
          <Link href="/impressum">Impressum</Link>
        </nav>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <SectionLabel className="mb-2">{label}</SectionLabel>
      {children}
    </div>
  );
}

function AccentSwatch({
  name,
  active,
  onSelect,
}: {
  name: AccentName;
  active: boolean;
  onSelect: () => void;
}) {
  const { accent } = ACCENTS[name];
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex h-11 w-11 items-center justify-center rounded-full text-white"
      style={{ background: accent, outline: active ? `2px solid ${accent}` : "none", outlineOffset: 3 }}
      aria-label={name}
      aria-pressed={active}
    >
      {active ? <CheckIcon size={16} /> : null}
    </button>
  );
}
