"use client";

// Edit a logged session: same fields as "Training eintragen", prefilled from
// the entry. Switching the variant only re-files the session; it keeps the
// entered sets (unlike logging, where it re-prefills from that variant).

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { SessionScreen } from "@/components/exercise/session-fields";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useGymData, useUpdateHistoryEntry } from "@/lib/data/hooks";
import { buildEntryDraft, keyFor, logHasValidSet, parseLogSets, type LogDraft } from "@/lib/domain/drafts";
import { bestTopWeight } from "@/lib/domain/selectors";
import { variantOptionsForEntry } from "@/lib/domain/variants";
import type { Exercise, HistoryEntry } from "@/lib/domain/types";

export default function EditTrainingPage() {
  const { id, entryId } = useParams<{ id: string; entryId: string }>();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const exercise = data?.exercises.find((e) => e.id === id);
  const entry = exercise?.history.find((h) => h.id === entryId);

  if (isPending || !exercise || !entry) {
    return (
      <Screen>
        <ScreenHeader backLabel="Abbrechen" title="Training bearbeiten" />
        {isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <CenteredNote>{isPending ? "Lädt …" : "Training nicht gefunden."}</CenteredNote>
        )}
      </Screen>
    );
  }

  return <EditTrainingForm key={`${exercise.id}:${entry.id}`} exercise={exercise} entry={entry} />;
}

function EditTrainingForm({ exercise, entry }: { exercise: Exercise; entry: HistoryEntry }) {
  const router = useRouter();
  const updateEntry = useUpdateHistoryEntry();
  // Archived variants stay selectable for their own trainings (see variantOptionsForEntry).
  const variantOptions = variantOptionsForEntry(exercise, entry.variant);
  const [variantKey, setVariantKey] = useState(() =>
    variantOptions?.includes(entry.variant) ? entry.variant : keyFor(exercise, entry.variant),
  );
  const [draft, setDraft] = useState<LogDraft>(() => buildEntryDraft(entry));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const canSave = !saving && !!draft.date && logHasValidSet(draft);

  async function save() {
    if (!canSave) return;
    const sets = parseLogSets(draft);
    if (!sets.length) return;
    setSaving(true);
    setFailed(false);
    try {
      await updateEntry(exercise.id, {
        ...entry,
        date: draft.date,
        variant: variantKey,
        sets,
        note: draft.note,
      });
      router.back();
    } catch {
      setSaving(false);
      setFailed(true);
    }
  }

  return (
    <SessionScreen
      title="Training bearbeiten"
      exerciseName={exercise.name}
      variants={variantOptions}
      variantKey={variantKey}
      onVariantChange={setVariantKey}
      draft={draft}
      setDraft={setDraft}
      best={bestTopWeight(exercise, variantKey)}
      canSave={canSave}
      saving={saving}
      failed={failed}
      onSave={save}
    />
  );
}
