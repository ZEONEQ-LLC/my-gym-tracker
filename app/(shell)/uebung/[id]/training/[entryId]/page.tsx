"use client";

// One logged session of an exercise. Reached from the exercise's «Verlauf» or
// the Verlauf tab's «Alle Trainings». The main action edits the session;
// deleting asks in a Sheet first.

import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/gt/controls";
import { StatRow } from "@/components/gt/history";
import { Notice, ScreenTop, Sheet } from "@/components/gt/shell";
import { LoadNumber } from "@/components/gt/stack";
import { Screen, ScreenHeader, useBack } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { StickyCta } from "@/components/ui/sticky-cta";
import { useDeleteHistoryEntry, useGymData } from "@/lib/data/hooks";
import { vmEntry } from "@/lib/domain/selectors";

const COUNT_WORDS = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];

/** «Der Satz verschwindet» / «Die drei Sätze verschwinden». */
function setsGoneText(n: number): string {
  if (n === 1) return "Der Satz verschwindet";
  return `Die ${COUNT_WORDS[n] ?? n} Sätze verschwinden`;
}

export default function TrainingDetailPage() {
  const router = useRouter();
  const back = useBack();
  const { id, entryId } = useParams<{ id: string; entryId: string }>();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const deleteEntry = useDeleteHistoryEntry();
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(false);

  const exercise = data?.exercises.find((e) => e.id === id);
  const vm = useMemo(() => (exercise ? vmEntry(exercise, entryId) : null), [exercise, entryId]);

  if (isPending || !vm) {
    return (
      <Screen>
        <ScreenHeader />
        {isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <CenteredNote>
            {isPending ? "Lädt …" : deleting ? "Training gelöscht." : "Training nicht gefunden."}
          </CenteredNote>
        )}
      </Screen>
    );
  }

  async function remove() {
    setDeleting(true);
    setError(false);
    try {
      await deleteEntry(id, entryId);
      back();
    } catch {
      setDeleting(false);
      setError(true);
    }
  }

  const exerciseLabel = vm.variant ? `${vm.exerciseName}, ${vm.variant}` : vm.exerciseName;

  return (
    <Screen>
      <ScreenHeader title={vm.dateLong} reveal />
      <ScreenTop joined>
        <div>
          <p className="label">{exerciseLabel}</p>
          <h1 className="screen-title">{vm.dateLong}</h1>
          <p className="label">{vm.rel}</p>
        </div>
      </ScreenTop>

      <section>
        <h2 className="label gt-dim gt-screen__h">Sätze</h2>
        <div className="gt-list">
          {vm.sets.map((s) => (
            <StatRow
              key={s.n}
              label={`Satz ${s.n}`}
              value={
                <>
                  {s.reps} <i className="gt-x">×</i> <LoadNumber kg={s.weight} max={vm.best} size="lg" />
                </>
              }
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="label gt-dim gt-screen__h">Dieses Training</h2>
        <div className="gt-list">
          <StatRow label="Höchstes Gewicht" value={<LoadNumber kg={vm.topWeight} max={vm.best} size="lg" />} />
          <StatRow label="Total bewegt" value={`${vm.volumeText} kg`} />
        </div>
      </section>

      {vm.note ? <p className="text gt-detail__note">{vm.note}</p> : null}

      <Button variant="ghost" icon="loeschen" onClick={() => setAsking(true)}>
        Training löschen
      </Button>

      <StickyCta onClick={() => router.push(`/uebung/${id}/training/${entryId}/bearbeiten`)}>
        Training bearbeiten
      </StickyCta>

      <Sheet
        open={asking}
        title={`Training vom ${vm.dateShort} löschen?`}
        onClose={() => (deleting ? undefined : setAsking(false))}
        actions={
          <>
            <Button block size="lg" variant="secondary" disabled={deleting} onClick={() => setAsking(false)}>
              Behalten
            </Button>
            <Button block size="lg" variant="danger" busy={deleting} onClick={remove}>
              {deleting ? "Löscht" : "Löschen"}
            </Button>
          </>
        }
      >
        {error ? (
          <Notice kind="error" title="Löschen hat nicht geklappt">
            Das Training ist noch da. Prüfe die Verbindung und versuche es nochmals.
          </Notice>
        ) : (
          <p className="text">
            {`${setsGoneText(vm.setCount)} aus Verlauf und Statistik. Das lässt sich nicht rückgängig machen.`}
          </p>
        )}
      </Sheet>
    </Screen>
  );
}
