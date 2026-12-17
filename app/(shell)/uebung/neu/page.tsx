"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PhotoUpload } from "@/components/exercise/photo";
import { NumberField, TextArea, TextField } from "@/components/ui/fields";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { SectionLabel } from "@/components/ui/primitives";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { LoadError } from "@/components/ui/states";
import { StickyCta } from "@/components/ui/sticky-cta";
import { useGymData, useUpsertExercise } from "@/lib/data/hooks";
import { newExerciseDraft } from "@/lib/domain/drafts";
import { cleanVariantNames, uniqueExerciseId } from "@/lib/domain/variants";
import { canonicalCategory, FALLBACK_CATEGORY, groupOrder } from "@/lib/domain/categories";
import { DEFAULT_TARGET_REPS, DEFAULT_TARGET_SETS, Exercise } from "@/lib/domain/types";

export default function NewExercisePage() {
  const router = useRouter();
  const { data, isError, isFetching, refetch } = useGymData();
  const upsertExercise = useUpsertExercise();

  const groups = useMemo(() => groupOrder(data?.exercises ?? []), [data]);
  const [draft, setDraft] = useState(() => newExerciseDraft(""));

  // Nothing is preselected: a new exercise without a chosen category goes to «Weitere».
  const selectedGroup = draft.customGroup.trim() ? null : draft.group;

  // Saving needs the loaded exercise list: the id is the slug, and without the
  // list a clash can't be detected, so the upsert would overwrite that exercise.
  const canSave = !!data && draft.name.trim().length > 0;

  function patch(p: Partial<typeof draft>) {
    setDraft((d) => ({ ...d, ...p }));
  }

  async function save() {
    const name = draft.name.trim();
    if (!name || !data) return;
    // A typed «brust» files under «Brust» instead of a second, almost equal group.
    const group = canonicalCategory(draft.customGroup, groups) || draft.group || FALLBACK_CATEGORY;
    const variants = draft.useVariants ? cleanVariantNames(draft.variantRows.map((v) => v.name)) : [];
    const paramObj: Record<string, string> = {};
    draft.paramRows.forEach((r) => {
      const n = r.name.trim();
      if (n) paramObj[n] = r.value || "";
    });
    const settings: Record<string, Record<string, string>> = {};
    if (variants.length) variants.forEach((v) => (settings[v] = { ...paramObj }));
    else settings.default = paramObj;

    const id = uniqueExerciseId(name, data.exercises);

    const exercise: Exercise = {
      id,
      name,
      group,
      photo: draft.photo || null,
      variants: variants.length ? variants : null,
      targetSets: Math.max(1, parseInt(draft.targetSets, 10) || DEFAULT_TARGET_SETS),
      targetReps: Math.max(1, parseInt(draft.targetReps, 10) || DEFAULT_TARGET_REPS),
      settings,
      note: draft.note || "",
      history: [],
    };
    await upsertExercise(exercise);
    router.replace(`/uebung/${id}`);
  }

  if (isError) {
    return (
      <Screen>
        <ScreenHeader backLabel="Abbrechen" title="Neue Übung" />
        <LoadError onRetry={() => refetch()} retrying={isFetching} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader backLabel="Abbrechen" title="Neue Übung" />

      <div className="flex-1">
        <SectionLabel className="mb-2">Name</SectionLabel>
        <TextField placeholder="z. B. Beinpresse" value={draft.name} onChange={(e) => patch({ name: e.target.value })} />

        <div className="mt-5">
          <SectionLabel className="mb-2">Foto</SectionLabel>
          <div className="flex items-center gap-3.5">
            <PhotoUpload
              photo={draft.photo}
              size={76}
              radius={17}
              onChange={(url) => patch({ photo: url })}
              onRemove={() => patch({ photo: null })}
            />
            <div className="fs-12.5 leading-snug text-ink-2">
              {draft.photo ? "Tippe auf ✕ zum Entfernen." : "Optional – Maschine fotografieren oder hochladen."}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <SectionLabel className="mb-2">Kategorie</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => {
              const on = g === selectedGroup;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => patch({ group: g, customGroup: "" })}
                  className="rounded-full border px-3 py-1.5 fs-13 font-semibold"
                  style={{
                    background: on ? "var(--accent-soft)" : "#fff",
                    borderColor: on ? "var(--accent)" : "#e6e4df",
                    color: on ? "var(--accent)" : "#55595e",
                  }}
                >
                  {g}
                </button>
              );
            })}
          </div>
          <TextField
            className="mt-2.5"
            placeholder="Eigene Kategorie …"
            value={draft.customGroup}
            onChange={(e) => patch({ customGroup: e.target.value })}
          />
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <SectionLabel>Varianten</SectionLabel>
            <Toggle on={draft.useVariants} onChange={(on) => patch({ useVariants: on })} />
          </div>
          {draft.useVariants ? (
            <div className="mt-2.5 flex flex-col gap-2.5">
              {draft.variantRows.map((v, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <TextField
                    placeholder={`Variante ${i + 1}`}
                    value={v.name}
                    onChange={(e) => {
                      const variantRows = draft.variantRows.slice();
                      variantRows[i] = { name: e.target.value };
                      patch({ variantRows });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (draft.variantRows.length <= 1) return;
                      const variantRows = draft.variantRows.slice();
                      variantRows.splice(i, 1);
                      patch({ variantRows });
                    }}
                    className="flex h-[50px] w-[36px] shrink-0 items-center justify-center text-ink-2"
                    aria-label="Variante entfernen"
                  >
                    <CloseIcon />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => patch({ variantRows: [...draft.variantRows, { name: "" }] })}
                className="flex h-[44px] w-full items-center justify-center gap-2 rounded-[13px] border border-dashed fs-13.5 font-bold text-ink-2"
                style={{ borderColor: "#cfccc3" }}
              >
                <PlusIcon size={13} /> Variante hinzufügen
              </button>
            </div>
          ) : null}
        </div>

        <div className="mt-5">
          <SectionLabel className="mb-2">Zielvorgabe</SectionLabel>
          <div className="flex items-center gap-3">
            <label className="flex-1">
              <NumberField value={draft.targetSets} onChange={(e) => patch({ targetSets: e.target.value.replace(/[^0-9]/g, "") })} aria-label="Sätze" />
            </label>
            <span className="fs-13 text-muted">Sätze ×</span>
            <label className="flex-1">
              <NumberField value={draft.targetReps} onChange={(e) => patch({ targetReps: e.target.value.replace(/[^0-9]/g, "") })} aria-label="Wiederholungen" />
            </label>
            <span className="fs-13 text-muted">Wdh</span>
          </div>
        </div>

        <div className="mt-5">
          <SectionLabel className="mb-2">Einstellungs-Eigenschaften</SectionLabel>
          <div className="flex flex-col gap-2.5">
            {draft.paramRows.map((r, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <TextField
                  placeholder="Eigenschaft"
                  value={r.name}
                  onChange={(e) => {
                    const paramRows = draft.paramRows.slice();
                    paramRows[i] = { ...paramRows[i], name: e.target.value };
                    patch({ paramRows });
                  }}
                />
                <TextField
                  placeholder="Wert"
                  value={r.value}
                  onChange={(e) => {
                    const paramRows = draft.paramRows.slice();
                    paramRows[i] = { ...paramRows[i], value: e.target.value };
                    patch({ paramRows });
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const paramRows = draft.paramRows.slice();
                    paramRows.splice(i, 1);
                    patch({ paramRows: paramRows.length ? paramRows : [{ name: "", value: "" }] });
                  }}
                  className="flex h-[50px] w-[36px] shrink-0 items-center justify-center text-ink-2"
                  aria-label="Eigenschaft entfernen"
                >
                  <CloseIcon />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => patch({ paramRows: [...draft.paramRows, { name: "", value: "" }] })}
            className="mt-3 flex h-[44px] w-full items-center justify-center gap-2 rounded-[13px] border border-dashed fs-13.5 font-bold text-ink-2"
            style={{ borderColor: "#cfccc3" }}
          >
            <PlusIcon size={13} /> Eigenschaft hinzufügen
          </button>
        </div>

        <div className="mt-5">
          <SectionLabel className="mb-2">Zu beachten</SectionLabel>
          <TextArea placeholder="Optionale Notiz …" value={draft.note} onChange={(e) => patch({ note: e.target.value })} />
        </div>
      </div>

      <StickyCta onClick={save} disabled={!canSave}>
        Übung erstellen
      </StickyCta>
    </Screen>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="relative h-[26px] w-[46px] rounded-full transition-colors"
      style={{ background: on ? "var(--accent)" : "#d2cfc7" }}
    >
      <span
        className="absolute top-[3px] h-5 w-5 rounded-full bg-white transition-all"
        style={{ left: on ? 23 : 3 }}
      />
    </button>
  );
}
