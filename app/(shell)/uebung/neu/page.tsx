"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CategoryField } from "@/components/exercise/category-field";
import { PhotoField } from "@/components/exercise/photo-field";
import { GoalFields, SettingsFields } from "@/components/exercise/settings-fields";
import { Button, IconButton, TextField } from "@/components/gt/controls";
import { Notice } from "@/components/gt/shell";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { LoadError } from "@/components/ui/states";
import { StickyCta } from "@/components/ui/sticky-cta";
import { useGymData, useUpsertExercise } from "@/lib/data/hooks";
import { groupOrder } from "@/lib/domain/categories";
import {
  buildNewExercise,
  categoryError,
  newExerciseDraft,
  newVariantRowErrors,
  type NewExerciseDraft,
  type ParamDraft,
} from "@/lib/domain/drafts";
import { cleanVariantNames, uniqueExerciseId } from "@/lib/domain/variants";

export default function NewExercisePage() {
  const router = useRouter();
  const { data, isError, isFetching, refetch } = useGymData();
  const upsertExercise = useUpsertExercise();

  const categories = useMemo(() => groupOrder(data?.exercises ?? []), [data]);
  const [draft, setDraft] = useState<NewExerciseDraft>(() => newExerciseDraft());
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  // A retry with the same name keeps the id: a first attempt that reached the
  // database without an answer is then overwritten, not created twice.
  const [attempt, setAttempt] = useState<{ id: string; name: string } | null>(null);
  const failNotice = useRef<HTMLDivElement>(null);
  const setParams = useMemo(
    () => (fn: (rows: ParamDraft[]) => ParamDraft[]) => setDraft((d) => ({ ...d, paramRows: fn(d.paramRows) })),
    [],
  );

  useEffect(() => {
    if (failed) failNotice.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [failed]);

  // Saving needs the loaded exercise list: the id is the slug, and without the
  // list a clash can't be detected, so the upsert would overwrite that exercise.
  const name = draft.name.trim();
  const canSave = !!data && name.length > 0;
  const catError = categoryError(draft.category);
  const variantErrors = newVariantRowErrors(draft.variantRows);

  function patch(p: Partial<NewExerciseDraft>) {
    setDraft((d) => ({ ...d, ...p }));
  }
  function addVariants() {
    setDraft((d) => {
      const next = (n: number) => ({ id: "v" + (d.variantRows.reduce((m, r) => Math.max(m, parseInt(r.id.slice(1), 10) + 1), 0) + n), name: "" });
      return { ...d, variantRows: d.variantRows.length ? [...d.variantRows, next(0)] : [next(0), next(1)] };
    });
  }

  async function save() {
    if (!canSave || saving || !data) return;
    if (catError || variantErrors.some(Boolean)) return setShowErrors(true);
    const id = attempt && attempt.name === name ? attempt.id : uniqueExerciseId(name, data.exercises);
    setAttempt({ id, name });
    setSaving(true);
    setFailed(false);
    try {
      const variants = cleanVariantNames(draft.variantRows.map((v) => v.name));
      await upsertExercise(buildNewExercise(draft, id, variants, categories));
      router.replace(`/uebung/${id}`);
    } catch {
      setSaving(false);
      setFailed(true);
    }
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

      <TextField label="Name" placeholder="Beinpresse" value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
      <PhotoField value={draft.photo} onChange={(photo) => patch({ photo })} />
      <CategoryField
        options={categories}
        value={draft.category}
        error={showErrors ? catError : null}
        onChange={(category) => patch({ category })}
      />
      <SettingsFields heading="Einstellungen" rows={draft.paramRows} setRows={setParams} />
      <GoalFields sets={draft.targetSets} reps={draft.targetReps} onChange={patch} />
      <TextField
        label="Zu beachten"
        multiline
        placeholder="Schulterblätter aktiv zusammenziehen."
        value={draft.note}
        onChange={(e) => patch({ note: e.target.value })}
      />

      <section className="gt-variant-rows">
        {draft.variantRows.length ? <h2 className="label gt-dim gt-screen__h">Varianten</h2> : null}
        {draft.variantRows.map((v, i) => (
          <div key={v.id} className="gt-param">
            <TextField
              label={`Variante ${i + 1}`}
              placeholder={i === 0 ? "Ruderzug" : "Brustpresse"}
              value={v.name}
              error={showErrors ? (variantErrors[i] ?? undefined) : undefined}
              onChange={(e) =>
                setDraft((d) => ({ ...d, variantRows: d.variantRows.map((r) => (r.id === v.id ? { ...r, name: e.target.value } : r)) }))
              }
            />
            <IconButton
              icon="x"
              label={`Variante ${i + 1} entfernen`}
              onClick={() => setDraft((d) => ({ ...d, variantRows: d.variantRows.filter((r) => r.id !== v.id) }))}
            />
          </div>
        ))}
        <Button variant="ghost" icon="plus" onClick={addVariants}>
          {draft.variantRows.length ? "Variante hinzufügen" : "Varianten hinzufügen"}
        </Button>
      </section>

      {failed ? (
        <div ref={failNotice} style={{ scrollMarginBottom: 120 }}>
          <Notice kind="error" title="Anlegen hat nicht geklappt" action="Nochmals versuchen" onAction={save}>
            Deine Eingaben bleiben stehen. Prüfe die Verbindung.
          </Notice>
        </div>
      ) : null}

      <StickyCta onClick={save} disabled={!canSave && !saving} busy={saving}>
        {saving ? "Legt an" : "Übung anlegen"}
      </StickyCta>
    </Screen>
  );
}
