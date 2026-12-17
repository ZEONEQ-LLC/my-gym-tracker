"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SessionScreen } from "@/components/exercise/session-fields";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useAddHistoryEntry, useGymData } from "@/lib/data/hooks";
import { buildLogDraft, keyFor, logHasValidSet, parseLogSets, type LogDraft } from "@/lib/domain/drafts";
import { bestTopWeight } from "@/lib/domain/selectors";
import type { Exercise } from "@/lib/domain/types";

export default function LogPage() {
  const { id } = useParams<{ id: string }>();
  const queryVariant = useSearchParams().get("v");
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const exercise = data?.exercises.find((e) => e.id === id);

  if (isPending || !exercise) {
    return (
      <Screen>
        <ScreenHeader backLabel="Abbrechen" title="Training eintragen" />
        {isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <CenteredNote>{isPending ? "Lädt …" : "Übung nicht gefunden."}</CenteredNote>
        )}
      </Screen>
    );
  }

  // The form owns its draft state; keying by exercise resets it if the user
  // lands on a different exercise.
  return <LogForm key={exercise.id} exercise={exercise} initialVariant={queryVariant} />;
}

function LogForm({ exercise, initialVariant }: { exercise: Exercise; initialVariant: string | null }) {
  const router = useRouter();
  const addHistoryEntry = useAddHistoryEntry();
  const { refetch } = useGymData();
  const [variantKey, setVariantKey] = useState(() => keyFor(exercise, initialVariant));
  const [draft, setDraft] = useState<LogDraft>(() => buildLogDraft(exercise, variantKey));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // A retry with unchanged inputs reuses the id, so it can't file the training
  // twice if the first request reached the database after all (see the catch).
  const [attempt, setAttempt] = useState<{ id: string; draft: string } | null>(null);

  const canSave = !saving && !!draft.date && logHasValidSet(draft);

  // Switching variant re-prefills the sets for that variant but keeps the
  // entered date + note (matches the prototype's onLogVariant).
  function switchVariant(v: string) {
    setVariantKey(v);
    setDraft((d) => ({ ...buildLogDraft(exercise, v), date: d.date, note: d.note }));
  }

  async function save() {
    if (!canSave) return;
    const sets = parseLogSets(draft);
    if (!sets.length) return;
    setSaving(true);
    setFailed(false);
    // Same inputs as the failed attempt: same id. Changed inputs: a new id, so
    // the 23505 shortcut below can never swallow the change.
    const key = JSON.stringify([variantKey, draft]);
    const id = attempt && attempt.draft === key ? attempt.id : "e" + Date.now();
    setAttempt({ id, draft: key });
    try {
      await addHistoryEntry(exercise.id, {
        id,
        date: draft.date,
        variant: variantKey,
        sets,
        note: draft.note,
      });
      router.back();
    } catch (e) {
      // 23505 (unique violation): an earlier attempt with this id did reach
      // the database, only its answer got lost. The training is saved.
      if ((e as { code?: string } | null)?.code === "23505") {
        await refetch();
        router.back();
        return;
      }
      setSaving(false);
      setFailed(true);
    }
  }

  return (
    <SessionScreen
      title="Training eintragen"
      exerciseName={exercise.name}
      variants={exercise.variants}
      variantKey={variantKey}
      onVariantChange={switchVariant}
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
