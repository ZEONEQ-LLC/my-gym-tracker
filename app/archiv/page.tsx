"use client";

// Archived exercises: hidden from the list, history still counts in stats.
// Outside the (shell) group, so no tab bar.

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Button, Press } from "@/components/gt/controls";
import { EmptyState, Notice } from "@/components/gt/shell";
import { PhotoSlot } from "@/components/gt/settings";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useGymData, useSetExerciseArchived } from "@/lib/data/hooks";
import { vmArchive } from "@/lib/domain/selectors";

type Outcome = { kind: "restored" | "failed"; id: string; name: string };

export default function ArchivePage() {
  const router = useRouter();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const setArchived = useSetExerciseArchived();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const screen = useRef<HTMLDivElement>(null);

  const items = useMemo(() => (data ? vmArchive(data) : []), [data]);

  // The outcome is replaced only when the next restore ends, so a «Nochmals
  // versuchen» keeps its Notice (and the focus) while it runs.
  async function restore(id: string, name: string) {
    setBusyId(id);
    try {
      await setArchived(id, false);
      setOutcome({ kind: "restored", id, name });
      // The card and its focused button are gone: go to «Öffnen» in the Notice.
      requestAnimationFrame(() => screen.current?.querySelector<HTMLElement>(".gt-notice .gt-link")?.focus());
    } catch {
      setOutcome({ kind: "failed", id, name });
      // While busy the button was disabled, which drops its focus: give it back.
      requestAnimationFrame(() =>
        Array.from(screen.current?.querySelectorAll<HTMLElement>("button[aria-label]") ?? [])
          .find((el) => el.getAttribute("aria-label") === `Zurückholen: ${name}`)
          ?.focus(),
      );
    } finally {
      setBusyId(null);
    }
  }

  // A Notice only stays while it still matches the data (another tab may have changed it).
  const failed = outcome?.kind === "failed" && items.some((i) => i.id === outcome.id) ? outcome : null;
  const restored =
    outcome?.kind === "restored" && data?.exercises.some((e) => e.id === outcome.id && !e.archivedAt) ? outcome : null;

  return (
    <Screen>
      <ScreenHeader title="Archiv" />
      <div ref={screen} className="gt-archive">
        {isPending ? (
          <CenteredNote>Lädt …</CenteredNote>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <>
            {restored ? (
              <Notice
                kind="success"
                title={`${restored.name} ist zurück in der Liste`}
                action="Öffnen"
                onAction={() => router.push(`/uebung/${restored.id}`)}
              />
            ) : null}
            {items.length === 0 ? (
              <EmptyState title="Nichts im Archiv">Archivierte Übungen findest du hier wieder.</EmptyState>
            ) : (
              <>
                <p className="text gt-dim">
                  Archivierte Übungen erscheinen nicht in der Liste. Ihre Trainings zählen weiter im Verlauf und in der
                  Statistik.
                </p>
                {failed ? (
                  <Notice
                    kind="error"
                    title="Nicht zurückgeholt"
                    action="Nochmals versuchen"
                    onAction={() => restore(failed.id, failed.name)}
                  >
                    {failed.name}: Es hat nicht geklappt. Prüfe die Verbindung und versuche es nochmals.
                  </Notice>
                ) : null}
                <ul className="gt-archive-list">
                  {items.map((it) => (
                    <li key={it.id} className="gt-card gt-archive-item">
                      <Press className="gt-archive-item__open" href={`/uebung/${it.id}`}>
                        {it.photo ? <PhotoSlot src={it.photo} size={56} /> : null}
                        <span className="gt-archive-item__text">
                          <span className="title">{it.name}</span>
                          <span className="caption gt-dim">
                            {it.group}, {it.sub}
                          </span>
                        </span>
                      </Press>
                      <Button
                        variant="secondary"
                        busy={busyId === it.id}
                        disabled={busyId !== null && busyId !== it.id}
                        onClick={() => restore(it.id, it.name)}
                        aria-label={`${busyId === it.id ? "Holt zurück" : "Zurückholen"}: ${it.name}`}
                      >
                        {busyId === it.id ? "Holt zurück" : "Zurückholen"}
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </Screen>
  );
}
