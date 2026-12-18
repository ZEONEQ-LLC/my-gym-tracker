"use client";

// Archive / restore / delete for one exercise. The question comes in a Sheet
// (design v2: title is the question, buttons are the answers). Delete is
// offered only while the exercise has no trainings (backlog decision
// 09.12.2026); everything else is archived so its history keeps counting.

import { useState } from "react";
import { Button } from "@/components/gt/controls";
import { Notice, Sheet } from "@/components/gt/shell";
import { useDeleteExercise, useSetExerciseArchived } from "@/lib/data/hooks";
import { isArchived } from "@/lib/domain/selectors";
import type { Exercise } from "@/lib/domain/types";

export type ArchiveOutcome = "archived" | "restored" | "deleted";
type Action = "archive" | "delete";

const FAILED = "Es hat nicht geklappt. Prüfe die Verbindung und versuche es nochmals.";

export function ArchiveActions({ exercise, onDone, onBeforeDelete }: {
  exercise: Exercise;
  onDone?: (outcome: ArchiveOutcome) => void;
  /** Called right before deleting, so the screen can keep showing the exercise until it navigates away. */
  onBeforeDelete?: () => void;
}) {
  const setArchived = useSetExerciseArchived();
  const deleteExercise = useDeleteExercise();
  const [confirm, setConfirm] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  // Which action failed: its Notice shows where that action was started.
  const [failed, setFailed] = useState<Action | "restore" | null>(null);

  const archived = isArchived(exercise);
  const canDelete = (exercise.history || []).length === 0;

  async function run(action: () => Promise<unknown>, outcome: ArchiveOutcome, name: Action | "restore") {
    setBusy(true);
    setFailed(null);
    try {
      if (outcome === "deleted") onBeforeDelete?.();
      await action();
      setConfirm(null);
      onDone?.(outcome);
    } catch {
      setFailed(name);
    } finally {
      setBusy(false);
    }
  }
  function ask(a: Action | null) {
    setFailed(null);
    setConfirm(a);
  }

  const isDelete = confirm === "delete";
  return (
    <section className="gt-archive-actions">
      {archived ? (
        <Button variant="ghost" icon="archiv" busy={busy && !confirm} onClick={() => run(() => setArchived(exercise.id, false), "restored", "restore")}>
          Aus dem Archiv zurückholen
        </Button>
      ) : (
        <Button variant="ghost" icon="archiv" onClick={() => ask("archive")}>
          Übung archivieren
        </Button>
      )}
      {canDelete ? (
        <Button variant="ghost" icon="loeschen" onClick={() => ask("delete")}>
          Übung löschen
        </Button>
      ) : null}
      {failed === "restore" ? (
        <Notice kind="error" title="Nicht zurückgeholt">
          {FAILED}
        </Notice>
      ) : null}

      <Sheet
        open={!!confirm}
        title={isDelete ? "Übung wirklich löschen?" : "Übung archivieren?"}
        onClose={() => (busy ? undefined : ask(null))}
        actions={
          <>
            <Button size="lg" variant="secondary" disabled={busy} onClick={() => ask(null)}>
              Behalten
            </Button>
            <Button
              size="lg"
              variant="danger"
              busy={busy}
              onClick={() =>
                isDelete
                  ? run(() => deleteExercise(exercise.id), "deleted", "delete")
                  : run(() => setArchived(exercise.id, true), "archived", "archive")
              }
            >
              {isDelete ? "Löschen" : "Archivieren"}
            </Button>
          </>
        }
      >
        <div className="gt-sheet-form">
          <p className="text">
            {isDelete
              ? "Das lässt sich nicht rückgängig machen."
              : "Sie verschwindet aus der Übersicht. Ihre Trainings bleiben im Verlauf und in der Statistik, und du kannst sie im Archiv zurückholen."}
          </p>
          {failed && failed === confirm ? (
            <Notice kind="error" title={isDelete ? "Nicht gelöscht" : "Nicht archiviert"}>
              {FAILED}
            </Notice>
          ) : null}
        </div>
      </Sheet>
    </section>
  );
}
