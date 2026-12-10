"use client";

// Manage an exercise's variants: rename, remove (archive), restore, add, and
// split a variant off into its own exercise. Each action opens an inline panel
// and is saved on its own; there is no page-level draft.

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/ui/fields";
import { ChevronRightIcon, PlusIcon } from "@/components/ui/icons";
import { Card, SectionLabel } from "@/components/ui/primitives";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useGymData, useRenameVariant, useSplitVariant, useUpsertExercise } from "@/lib/data/hooks";
import type { Exercise, GymData } from "@/lib/domain/types";
import {
  archivedVariants,
  canRemoveVariant,
  sessionsByVariant,
  splitVariant,
  uniqueExerciseId,
  variantNameError,
  withVariantAdded,
  withVariantRemoved,
  withVariantRenamed,
  withVariantRestored,
} from "@/lib/domain/variants";

type Panel =
  | { kind: "rename"; variant: string }
  | { kind: "remove"; variant: string }
  | { kind: "split"; variant: string }
  | { kind: "add" };

export default function VariantsPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const exercise = data?.exercises.find((e) => e.id === id);

  if (isPending || isError || !exercise || !data) {
    return (
      <Screen>
        <ScreenHeader title="Varianten" />
        {isError ? (
          <LoadError onRetry={() => refetch()} retrying={isFetching} />
        ) : (
          <CenteredNote>{isPending ? "Lädt …" : "Übung nicht gefunden."}</CenteredNote>
        )}
      </Screen>
    );
  }
  if (!exercise.variants) {
    return (
      <Screen>
        <ScreenHeader title="Varianten" subtitle={exercise.name} />
        <CenteredNote>Diese Übung hat keine Varianten.</CenteredNote>
      </Screen>
    );
  }
  return <VariantsEditor exercise={exercise} data={data} />;
}

function VariantsEditor({ exercise, data }: { exercise: Exercise; data: GymData }) {
  const upsertExercise = useUpsertExercise();
  const renameVariant = useRenameVariant();
  const splitVariantMut = useSplitVariant();

  const [panel, setPanel] = useState<Panel | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; name: string } | null>(null);

  const variants = exercise.variants || [];
  const counts = sessionsByVariant(exercise);
  const archived = archivedVariants(exercise);
  const removable = canRemoveVariant(exercise);

  function open(p: Panel, initialText = "") {
    setPanel(p);
    setText(initialText);
    setError(null);
    setCreated(null);
  }
  function close() {
    setPanel(null);
    setError(null);
  }

  async function run(action: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setPanel(null);
      after?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Speichern hat nicht geklappt. Bitte nochmals versuchen.");
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    if (!panel) return;
    if (panel.kind === "rename") {
      const to = text.trim();
      const err = variantNameError(exercise, to, panel.variant);
      if (err) return setError(err);
      if (to === panel.variant) return close();
      return run(() => renameVariant(withVariantRenamed(exercise, panel.variant, to), panel.variant, to));
    }
    if (panel.kind === "remove") {
      return run(() => upsertExercise(withVariantRemoved(exercise, panel.variant)));
    }
    if (panel.kind === "add") {
      const err = variantNameError(exercise, text);
      if (err) return setError(err);
      return run(() => upsertExercise(withVariantAdded(exercise, text)));
    }
    // split
    const name = text.trim();
    if (!name) return setError("Bitte gib einen Namen ein.");
    // A failed split leaves the cache untouched (it only updates on success),
    // so a retry computes the same id and the repository's upsert reuses it.
    const newId = uniqueExerciseId(name, data.exercises);
    const { created: c, original } = splitVariant(exercise, panel.variant, name, newId);
    return run(
      () => splitVariantMut(original, c, panel.variant),
      () => setCreated({ id: newId, name }),
    );
  }

  return (
    <Screen>
      <ScreenHeader title="Varianten" subtitle={exercise.name} />

      <div className="no-scrollbar flex-1 px-[22px] pt-2 pb-12">
        {created ? (
          <Link
            href={`/uebung/${created.id}`}
            className="mb-4 flex items-center justify-between gap-2 rounded-[15px] bg-accent-soft px-4 py-3 fs-13.5 font-semibold text-accent"
            role="status"
          >
            <span>«{created.name}» ist jetzt eine eigene Übung.</span>
            <ChevronRightIcon size={15} />
          </Link>
        ) : null}

        <SectionLabel className="mb-2">Aktiv</SectionLabel>
        <div className="flex flex-col gap-2.5">
          {variants.map((v) => {
            const n = counts[v] || 0;
            const isOpen = panel && panel.kind !== "add" && panel.variant === v ? panel : null;
            return (
              <Card key={v} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 truncate fs-16 font-bold text-ink">{v}</span>
                  <span className="shrink-0 fs-12.5 text-muted">{trainingsText(n)}</span>
                </div>

                {isOpen ? (
                  <PanelBody
                    panel={isOpen}
                    sessions={n}
                    text={text}
                    setText={setText}
                    error={error}
                    busy={busy}
                    onCancel={close}
                    onSubmit={submit}
                  />
                ) : (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    <ActionLink onClick={() => open({ kind: "rename", variant: v }, v)}>Umbenennen</ActionLink>
                    {removable ? (
                      <>
                        <ActionLink
                          onClick={() => open({ kind: "split", variant: v }, exercise.name + " " + v)}
                        >
                          Eigene Übung
                        </ActionLink>
                        <ActionLink danger onClick={() => open({ kind: "remove", variant: v })}>
                          Entfernen
                        </ActionLink>
                      </>
                    ) : null}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {panel?.kind === "add" ? (
          <Card className="mt-2.5 px-4 py-3">
            <div className="fs-15 font-bold text-ink">Neue Variante</div>
            <PanelBody
              panel={panel}
              sessions={0}
              text={text}
              setText={setText}
              error={error}
              busy={busy}
              onCancel={close}
              onSubmit={submit}
            />
          </Card>
        ) : (
          <button
            type="button"
            onClick={() => open({ kind: "add" })}
            className="mt-2.5 flex h-[46px] w-full items-center justify-center gap-2 rounded-[13px] border border-dashed fs-14 font-bold text-ink-2"
            style={{ borderColor: "#cfccc3" }}
          >
            <PlusIcon size={14} /> Variante hinzufügen
          </button>
        )}

        {archived.length ? (
          <div className="mt-7">
            <SectionLabel className="mb-2">Archiviert</SectionLabel>
            <p className="mb-2.5 fs-13 leading-snug text-ink-2">
              Nicht mehr in der Auswahl. Ihre Trainings zählen weiter im Verlauf und in der Statistik.
            </p>
            <div className="flex flex-col gap-2.5">
              {archived.map((a) => (
                <Card key={a.name} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate fs-15 font-bold text-ink">{a.name}</div>
                    <div className="fs-12.5 text-muted">{trainingsText(a.sessions)}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => upsertExercise(withVariantRestored(exercise, a.name)))}
                    className="h-[40px] shrink-0 rounded-[12px] bg-accent-soft px-3.5 fs-13 font-bold text-accent"
                  >
                    Zurückholen
                  </button>
                </Card>
              ))}
            </div>
          </div>
        ) : null}

        {!panel && error ? <div className="mt-3 fs-13 text-neg">{error}</div> : null}
      </div>
    </Screen>
  );
}

function PanelBody({
  panel,
  sessions,
  text,
  setText,
  error,
  busy,
  onCancel,
  onSubmit,
}: {
  panel: Panel;
  sessions: number;
  text: string;
  setText: (v: string) => void;
  error: string | null;
  busy: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const hasInput = panel.kind !== "remove";
  const hint =
    panel.kind === "rename"
      ? sessions
        ? "Die bisherigen Trainings übernehmen den neuen Namen."
        : null
      : panel.kind === "remove"
        ? sessions
          ? "Die Variante verschwindet aus der Auswahl. Ihre Trainings bleiben im Verlauf und in der Statistik; du kannst sie unter «Archiviert» zurückholen."
          : "Die Variante hat keine Trainings und wird entfernt."
        : panel.kind === "split"
          ? "Neue Übung mit den Einstellungen dieser Variante und dem gleichen Foto." +
            (sessions === 1 ? " Ihr Training zieht mit." : sessions ? ` Ihre ${sessions} Trainings ziehen mit.` : "") +
            " Die Variante verschwindet aus dieser Übung."
          : "Startet mit den Einstellungen der ersten Variante.";
  const submitLabel =
    panel.kind === "rename"
      ? "Umbenennen"
      : panel.kind === "remove"
        ? "Entfernen"
        : panel.kind === "split"
          ? "Übung erstellen"
          : "Hinzufügen";

  return (
    <form
      className="mt-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {hasInput ? (
        <TextField
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={panel.kind === "split" ? "Name der neuen Übung" : "Name der Variante"}
          aria-label={panel.kind === "split" ? "Name der neuen Übung" : "Name der Variante"}
        />
      ) : null}
      {hint ? <div className={"fs-13 leading-snug text-ink-2" + (hasInput ? " mt-2" : "")}>{hint}</div> : null}
      {error ? <div className="mt-2 fs-13 text-neg">{error}</div> : null}
      <div className="mt-3 flex gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="h-[44px] flex-1 rounded-[12px] bg-fill fs-14 font-bold text-ink"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={busy}
          className={
            "h-[44px] flex-1 rounded-[12px] fs-14 font-bold text-white " +
            (panel.kind === "remove" ? "bg-neg" : "bg-accent")
          }
        >
          {busy ? "Bitte warten …" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function ActionLink({
  children,
  onClick,
  danger = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={"py-1 fs-13.5 font-bold " + (danger ? "text-neg" : "text-accent")}
    >
      {children}
    </button>
  );
}

function trainingsText(n: number): string {
  return n === 0 ? "Keine Trainings" : n === 1 ? "1 Training" : n + " Trainings";
}
