"use client";

// Archive / restore / delete for one exercise, with inline confirmation.
// Delete is offered only while the exercise has no trainings (backlog decision
// 09.12.2026); everything else is archived so its history keeps counting.

import { useState } from "react";
import { TrashIcon } from "@/components/ui/icons";
import { useDeleteExercise, useSetExerciseArchived } from "@/lib/data/hooks";
import { isArchived } from "@/lib/domain/selectors";
import type { Exercise } from "@/lib/domain/types";

export type ArchiveOutcome = "archived" | "restored" | "deleted";

export function ArchiveActions({
  exercise,
  onDone,
}: {
  exercise: Exercise;
  onDone?: (outcome: ArchiveOutcome) => void;
}) {
  const setArchived = useSetExerciseArchived();
  const deleteExercise = useDeleteExercise();
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const archived = isArchived(exercise);
  const canDelete = (exercise.history || []).length === 0;

  async function run(action: () => Promise<unknown>, outcome: ArchiveOutcome) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setConfirm(null);
      onDone?.(outcome);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Etwas ist schiefgelaufen. Bitte versuche es erneut.");
    } finally {
      setBusy(false);
    }
  }

  if (confirm) {
    const isDelete = confirm === "delete";
    return (
      <div className="rounded-[15px] border border-line bg-surface p-4">
        <div className="fs-15 font-bold text-ink">
          {isDelete ? "Übung wirklich löschen?" : "Übung archivieren?"}
        </div>
        <div className="mt-0.5 fs-13 leading-snug text-ink-2">
          {isDelete
            ? "Das lässt sich nicht rückgängig machen."
            : "Sie verschwindet aus der Übersicht. Ihre Trainings bleiben im Verlauf und in der Statistik, und du kannst sie im Archiv zurückholen."}
        </div>
        <div className="mt-3 flex gap-2.5">
          <button
            type="button"
            onClick={() => setConfirm(null)}
            disabled={busy}
            className="h-[46px] flex-1 rounded-[13px] bg-fill fs-14 font-bold text-ink"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() =>
              isDelete
                ? run(() => deleteExercise(exercise.id), "deleted")
                : run(() => setArchived(exercise.id, true), "archived")
            }
            disabled={busy}
            className={
              "h-[46px] flex-1 rounded-[13px] fs-14 font-bold text-white " + (isDelete ? "bg-neg" : "bg-accent")
            }
          >
            {busy ? "Bitte warten …" : isDelete ? "Löschen" : "Archivieren"}
          </button>
        </div>
        {error ? <div className="mt-2 fs-13 text-neg">{error}</div> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {archived ? (
        <button
          type="button"
          onClick={() => run(() => setArchived(exercise.id, false), "restored")}
          disabled={busy}
          className="h-[46px] w-full rounded-[13px] bg-accent-soft fs-14 font-bold text-accent"
        >
          {busy ? "Bitte warten …" : "Aus dem Archiv zurückholen"}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setConfirm("archive")}
          className="h-[46px] w-full rounded-[13px] border border-line fs-14 font-bold text-ink"
        >
          Übung archivieren
        </button>
      )}
      {canDelete ? (
        <button
          type="button"
          onClick={() => setConfirm("delete")}
          className="flex h-[46px] w-full items-center justify-center gap-2 rounded-[13px] border fs-14 font-bold text-neg"
          style={{ borderColor: "#ecd3ce" }}
        >
          <TrashIcon size={15} /> Übung löschen
        </button>
      ) : null}
      {error ? <div className="fs-13 text-neg">{error}</div> : null}
    </div>
  );
}
