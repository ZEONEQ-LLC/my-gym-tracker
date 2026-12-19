"use client";

// Gerät ablesen: you stand at the machine, phone at arm's length, and read the
// settings and the last weight. Everything else (bars, history) is below.
// Used by the route /uebung/[id] and, from 1080px, as the preview of the first
// exercise next to the list on / (see app/(shell)/layout.tsx).

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Button, ChoiceChips, IconButton, SegmentedControl } from "@/components/gt/controls";
import { DeltaChip, ProgressBars } from "@/components/gt/history";
import { PhotoSlot, SettingsPlate } from "@/components/gt/settings";
import { Notice, ScreenTop, Sheet } from "@/components/gt/shell";
import { LastSession, SessionEntry } from "@/components/gt/training";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { StickyCta } from "@/components/ui/sticky-cta";
import { useGymData, useSetExerciseArchived, useUpsertExercise } from "@/lib/data/hooks";
import { keyFor } from "@/lib/domain/drafts";
import { isArchived, shownVariant, vmDetail } from "@/lib/domain/selectors";
import { downscaleImage } from "@/lib/photo";

export function ExerciseDetail({ id }: { id: string }) {
  const router = useRouter();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const upsertExercise = useUpsertExercise();
  const setArchived = useSetExerciseArchived();
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exercise = data?.exercises.find((e) => e.id === id);
  const [variant, setVariant] = useState<string | null>(null);

  const activeVariant = exercise?.variants?.length ? variant ?? shownVariant(exercise) : null;
  const key = exercise ? keyFor(exercise, activeVariant) : "default";
  const vm = useMemo(() => (exercise ? vmDetail(exercise, key) : null), [exercise, key]);

  if (isPending || isError || !exercise || !vm) {
    return (
      <Screen root>
        <ScreenHeader />
        {isPending ? (
          <CenteredNote>Lädt …</CenteredNote>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <CenteredNote>Übung nicht gefunden.</CenteredNote>
        )}
      </Screen>
    );
  }

  const archived = isArchived(exercise);
  const query = vm.hasVariants ? `?v=${encodeURIComponent(key)}` : "";
  const editHref = `/uebung/${id}/einstellungen${query}`;
  const logHref = `/uebung/${id}/eintragen${query}`;

  async function restore() {
    setRestoring(true);
    setRestoreError(null);
    try {
      await setArchived(exercise!.id, false);
    } catch {
      setRestoreError("Prüfe die Verbindung und versuche es nochmals.");
    } finally {
      setRestoring(false);
    }
  }

  async function savePhoto(photo: string | null) {
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      await upsertExercise({ ...exercise!, photo });
      setPhotoSheet(false);
    } catch {
      setPhotoError("Das Foto ist nicht gesichert. Prüfe die Verbindung und versuche es nochmals.");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    let url: string;
    try {
      url = await downscaleImage(file);
    } catch {
      setPhotoSheet(false);
      setPhotoError("Dieses Bild lässt sich nicht lesen. Nimm ein Foto im Format JPEG, PNG oder HEIC.");
      return;
    }
    await savePhoto(url);
  }

  const pickPhoto = () => {
    if (photoBusy) return;
    setPhotoError(null);
    if (vm.photo) setPhotoSheet(true);
    else fileRef.current?.click();
  };

  const Variants = vm.variants.length > 3 ? ChoiceChips : SegmentedControl;

  return (
    <Screen root>
      <ScreenHeader
        title={vm.name}
        reveal
        right={<IconButton icon="einstellungen" label="Einstellungen bearbeiten" tone="fill" href={editHref} />}
      />
      <ScreenTop joined>
        <div className="gt-detail__id">
          <div>
            <p className="label">{`${vm.group}, Ziel ${vm.goal}`}</p>
            <h1 className="screen-title">{vm.name}</h1>
          </div>
          <PhotoSlot src={vm.photo} alt={`Foto von ${vm.name}`} size={64} onPick={pickPhoto} label={vm.photo ? "Foto vom Gerät" : undefined} />
        </div>
        {vm.hasVariants ? <Variants label="Variante" options={vm.variants} value={key} onChange={setVariant} /> : null}
        <div>
          <SettingsPlate settings={vm.settings} onEdit={() => router.push(editHref)} />
          {vm.last ? <LastSession when={vm.last.rel} sets={vm.last.sets} max={vm.best} /> : null}
        </div>
      </ScreenTop>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />

      {photoError && !photoSheet ? (
        <Notice kind="error" title="Foto nicht gesichert">
          {photoError}
        </Notice>
      ) : null}

      {archived ? (
        <Notice kind="info" title="Archiviert">
          Die Übung steht nicht in der Liste. Ihre Trainings zählen weiter im Verlauf.
        </Notice>
      ) : null}
      {restoreError ? (
        <Notice kind="error" title="Zurückholen hat nicht geklappt">
          {restoreError}
        </Notice>
      ) : null}

      {vm.note ? <p className="text gt-detail__note">{vm.note}</p> : null}

      {vm.bars.length > 1 ? (
        <section>
          <div className="gt-row">
            <h2 className="label gt-dim">{`Letzte ${vm.bars.length} Trainings`}</h2>
            <DeltaChip kind={vm.delta.kind}>{vm.delta.text}</DeltaChip>
          </div>
          <div className="gt-card">
            <ProgressBars bars={vm.bars} />
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="label gt-dim gt-screen__h">Verlauf</h2>
        {vm.history.length ? (
          <div className="gt-list">
            {vm.history.map((h) => (
              <SessionEntry
                key={h.id}
                day={h.day}
                month={h.month}
                title={h.rel}
                sets={h.sets}
                max={vm.best}
                note={h.note || undefined}
                href={`/uebung/${id}/training/${encodeURIComponent(h.id)}`}
              />
            ))}
          </div>
        ) : (
          <p className="text gt-dim">Noch kein Training eingetragen.</p>
        )}
      </section>

      {archived ? (
        <StickyCta onClick={restore} busy={restoring}>
          {restoring ? "Holt zurück" : "Aus dem Archiv zurückholen"}
        </StickyCta>
      ) : (
        <StickyCta icon="plus" onClick={() => router.push(logHref)}>
          Training eintragen
        </StickyCta>
      )}

      <Sheet
        open={photoSheet}
        title="Foto vom Gerät"
        onClose={() => (photoBusy ? undefined : setPhotoSheet(false))}
        actions={
          <>
            <Button block size="lg" variant="secondary" icon="kamera" disabled={photoBusy} onClick={() => fileRef.current?.click()}>
              Ersetzen
            </Button>
            <Button block size="lg" variant="danger" icon="loeschen" busy={photoBusy} onClick={() => savePhoto(null)}>
              Entfernen
            </Button>
          </>
        }
      >
        {vm.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- Data-URL aus der Datenbank
          <img className="gt-photo-view" src={vm.photo} alt={`Foto von ${vm.name}`} />
        ) : null}
        {photoError ? (
          <Notice kind="error" title="Foto nicht gesichert">
            {photoError}
          </Notice>
        ) : (
          <p className="text gt-dim">Ein neues Foto ersetzt das bisherige. Gezeigt wird es schwarz-weiss.</p>
        )}
      </Sheet>
    </Screen>
  );
}
