"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArchiveActions } from "@/components/exercise/archive-actions";
import { CategoryField } from "@/components/exercise/category-field";
import { GoalFields, SettingsFields } from "@/components/exercise/settings-fields";
import { Button, TextField } from "@/components/gt/controls";
import { Notice } from "@/components/gt/shell";
import { Screen, ScreenHeader, useBack } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { StickyCta } from "@/components/ui/sticky-cta";
import { useGymData, useUpsertExercise } from "@/lib/data/hooks";
import { groupOrder } from "@/lib/domain/categories";
import { applyEditDraft, buildEditDraft, categoryError, keyFor, type EditDraft, type ParamDraft } from "@/lib/domain/drafts";
import type { Exercise } from "@/lib/domain/types";

export default function EditSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const queryVariant = useSearchParams().get("v");
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  // While deleting, the screen keeps the exercise it shows: the cache drops it
  // before the screen navigates away, which would flash «Übung nicht gefunden.».
  const [deleting, setDeleting] = useState<Exercise | null>(null);
  const exercise = data?.exercises.find((e) => e.id === id) ?? (deleting?.id === id ? deleting : undefined);

  if (isPending || !data || !exercise) {
    return (
      <Screen>
        <ScreenHeader backLabel="Abbrechen" title="Einstellungen" />
        {isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <CenteredNote>{isPending ? "Lädt …" : "Übung nicht gefunden."}</CenteredNote>
        )}
      </Screen>
    );
  }

  // The variant comes from the address. No switch on this screen: switching
  // would drop unsaved input (Paket 4).
  const variantKey = keyFor(exercise, queryVariant);
  return (
    <EditForm
      key={`${exercise.id}:${variantKey}`}
      exercise={exercise}
      variantKey={variantKey}
      categories={groupOrder(data.exercises)}
      onBeforeDelete={() => setDeleting(exercise)}
    />
  );
}

function EditForm({ exercise, variantKey, categories, onBeforeDelete }: {
  exercise: Exercise;
  variantKey: string;
  categories: string[];
  onBeforeDelete: () => void;
}) {
  const router = useRouter();
  const back = useBack();
  const upsertExercise = useUpsertExercise();
  const [draft, setDraft] = useState<EditDraft>(() => buildEditDraft(exercise, variantKey));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const failNotice = useRef<HTMLDivElement>(null);
  const setRows = useMemo(
    () => (fn: (rows: ParamDraft[]) => ParamDraft[]) => setDraft((d) => ({ ...d, rows: fn(d.rows) })),
    [],
  );

  // A failed save shows its Notice near the bottom; bring it into view.
  useEffect(() => {
    if (failed) failNotice.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [failed]);

  const catError = categoryError(draft.category);

  async function save() {
    if (saving) return;
    if (catError) return setShowErrors(true);
    setSaving(true);
    setFailed(false);
    try {
      await upsertExercise(applyEditDraft(exercise, variantKey, draft, categories));
      back();
    } catch {
      setSaving(false);
      setFailed(true);
    }
  }

  return (
    <Screen>
      <ScreenHeader
        backLabel="Abbrechen"
        title="Einstellungen"
        subtitle={exercise.variants ? `${exercise.name}, ${variantKey}` : exercise.name}
      />

      <SettingsFields rows={draft.rows} setRows={setRows} />
      <GoalFields sets={draft.targetSets} reps={draft.targetReps} onChange={(p) => setDraft((d) => ({ ...d, ...p }))} />
      <TextField
        label="Zu beachten"
        multiline
        placeholder="Schulterblätter aktiv zusammenziehen."
        value={draft.note}
        onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
      />
      <CategoryField
        options={categories}
        value={draft.category}
        error={showErrors ? catError : null}
        onChange={(category) => setDraft((d) => ({ ...d, category }))}
      />

      {exercise.variants ? (
        <Button variant="ghost" icon="einstellungen" href={`/uebung/${exercise.id}/varianten`}>
          Varianten verwalten
        </Button>
      ) : null}
      <ArchiveActions
        exercise={exercise}
        onBeforeDelete={onBeforeDelete}
        onDone={(outcome) => {
          if (outcome !== "restored") router.replace("/");
        }}
      />

      {failed ? (
        <div ref={failNotice} style={{ scrollMarginBottom: 120 }}>
          <Notice kind="error" title="Sichern hat nicht geklappt" action="Nochmals versuchen" onAction={save}>
            Deine Eingaben bleiben stehen. Prüfe die Verbindung.
          </Notice>
        </div>
      ) : null}

      <StickyCta onClick={save} busy={saving}>
        {saving ? "Sichert" : "Sichern"}
      </StickyCta>
    </Screen>
  );
}
