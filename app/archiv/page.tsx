"use client";

// Archived exercises: hidden from the list, history still counts in stats.
// Outside the (shell) group, so no tab bar — like the uebung/* screens.

import Link from "next/link";
import { useMemo, useState } from "react";
import { PhotoThumb } from "@/components/exercise/photo";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useGymData, useSetExerciseArchived } from "@/lib/data/hooks";
import { vmArchive } from "@/lib/domain/selectors";

export default function ArchivePage() {
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const setArchived = useSetExerciseArchived();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const items = useMemo(() => (data ? vmArchive(data) : []), [data]);

  async function restore(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await setArchived(id, false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Zurückholen hat nicht geklappt.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen>
      <ScreenHeader title="Archiv" />
      <div className="no-scrollbar flex-1 px-[22px] pt-1 pb-10">
        {isPending ? (
          <CenteredNote>Lädt …</CenteredNote>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : items.length === 0 ? (
          <CenteredNote>Keine archivierten Übungen.</CenteredNote>
        ) : (
          <>
            <p className="mb-4 fs-13 leading-snug text-ink-2">
              Archivierte Übungen erscheinen nicht in der Übersicht. Ihre Trainings zählen weiter im
              Verlauf und in der Statistik.
            </p>
            {error ? <div className="mb-3 fs-13 text-neg">{error}</div> : null}
            <div className="flex flex-col gap-2.5">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-stretch overflow-hidden rounded-[17px] border bg-surface"
                  style={{ borderColor: "#e8e5dd" }}
                >
                  <Link href={`/uebung/${it.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-2.5">
                    <PhotoThumb photo={it.photo} size={54} radius={13} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate fs-16 font-bold text-ink">{it.name}</div>
                      <div className="truncate fs-13 font-medium text-muted">
                        {it.group} · {it.sub}
                      </div>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => restore(it.id)}
                    disabled={busyId !== null}
                    className="flex w-[96px] shrink-0 items-center justify-center border-l px-2 text-center fs-11 font-bold leading-tight"
                    style={{ background: "var(--accent-soft)", color: "var(--accent)", borderColor: "#e8e5dd" }}
                  >
                    {busyId === it.id ? "…" : "Zurückholen"}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}
