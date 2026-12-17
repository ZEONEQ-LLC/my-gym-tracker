"use client";

// Manage an exercise's variants: rename, remove (archive), restore, add, and
// split a variant off into its own exercise. Each action asks in a Sheet and is
// saved on its own; there is no page-level draft.

import { useRouter, useParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { Button, TextField } from "@/components/gt/controls";
import { Notice, Sheet } from "@/components/gt/shell";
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

const FAILED = "Es hat nicht geklappt. Prüfe die Verbindung und versuche es nochmals.";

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
  const router = useRouter();
  const upsertExercise = useUpsertExercise();
  const renameVariant = useRenameVariant();
  const splitVariantMut = useSplitVariant();
  const formId = useId();
  const screen = useRef<HTMLDivElement>(null);

  const [panel, setPanel] = useState<Panel | null>(null);
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [restoreFailed, setRestoreFailed] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; name: string } | null>(null);
  // A split retry with the same name keeps its id, even when a refetch has
  // meanwhile loaded the half-written new exercise (which would make
  // uniqueExerciseId answer «name-2» and create a duplicate).
  const [splitAttempt, setSplitAttempt] = useState<{ name: string; id: string } | null>(null);

  const locked = busy || restoring !== null;
  const variants = exercise.variants || [];
  const counts = sessionsByVariant(exercise);
  const archived = archivedVariants(exercise);
  const removable = canRemoveVariant(exercise);

  // The open Sheet only stays while its variant still exists: a refetch may
  // have removed or renamed it (other device), and a success removes it too.
  const sheetPanel = panel && (panel.kind === "add" || variants.includes(panel.variant)) ? panel : null;
  const sessions = sheetPanel && sheetPanel.kind !== "add" ? counts[sheetPanel.variant] || 0 : 0;
  const sheet = sheetPanel ? sheetText(sheetPanel, sessions) : null;

  function open(p: Panel, initialText = "") {
    setPanel(p);
    setText(initialText);
    setFieldError(null);
    setFailed(false);
    setCreated(null);
    setRestoreFailed(null);
  }
  function close() {
    if (busy) return;
    setPanel(null);
  }
  /** The button that opened the Sheet may be gone (removed or split variant): focus a stable target instead. */
  function focusAfter(selector: string) {
    requestAnimationFrame(() => screen.current?.querySelector<HTMLElement>(selector)?.focus());
  }
  /** Cards are keyed by name, so a renamed or restored variant gets a new card: focus its «Umbenennen». */
  function focusVariant(name: string) {
    requestAnimationFrame(() =>
      Array.from(screen.current?.querySelectorAll<HTMLElement>("button[aria-label]") ?? [])
        .find((b) => b.getAttribute("aria-label") === `Umbenennen: ${name}`)
        ?.focus(),
    );
  }

  async function run(action: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    setFailed(false);
    try {
      await action();
      setPanel(null);
      after?.();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!sheetPanel || locked) return;
    const panel = sheetPanel;
    if (panel.kind === "rename") {
      const to = text.trim();
      const err = variantNameError(exercise, to, panel.variant);
      if (err) return setFieldError(err);
      if (to === panel.variant) return close();
      return run(
        () => renameVariant(withVariantRenamed(exercise, panel.variant, to), panel.variant, to),
        () => focusVariant(to),
      );
    }
    if (panel.kind === "remove") {
      return run(() => upsertExercise(withVariantRemoved(exercise, panel.variant)), () => focusAfter(".gt-variant-list > .gt-btn"));
    }
    if (panel.kind === "add") {
      const err = variantNameError(exercise, text);
      if (err) return setFieldError(err);
      return run(() => upsertExercise(withVariantAdded(exercise, text)));
    }
    // split
    const name = text.trim();
    if (!name) return setFieldError("Bitte gib einen Namen ein.");
    const newId = splitAttempt?.name === name ? splitAttempt.id : uniqueExerciseId(name, data.exercises);
    setSplitAttempt({ name, id: newId });
    const { created: c, original } = splitVariant(exercise, panel.variant, name, newId);
    return run(
      () => splitVariantMut(original, c, panel.variant),
      () => {
        setCreated({ id: newId, name });
        focusAfter(".gt-notice .gt-link");
      },
    );
  }

  async function restore(name: string) {
    setRestoring(name);
    setRestoreFailed(null);
    setCreated(null);
    try {
      await upsertExercise(withVariantRestored(exercise, name));
      focusVariant(name);
    } catch {
      setRestoreFailed(name);
    } finally {
      setRestoring(null);
    }
  }



  return (
    <Screen>
      <ScreenHeader title="Varianten" subtitle={exercise.name} />
      <div ref={screen} className="gt-variants">
        {created ? (
          <Notice kind="success" title={`«${created.name}» ist jetzt eine eigene Übung.`} action="Öffnen" onAction={() => router.push(`/uebung/${created.id}`)} />
        ) : null}

        <section className="gt-variant-list">
          <h2 className="label gt-dim gt-screen__h">Aktiv</h2>
          {variants.map((v) => (
            <article key={v} className="gt-card gt-variant-card">
              <div className="gt-variant-card__head">
                <h3 className="title">{v}</h3>
                <span className="caption gt-dim">{trainingsText(counts[v] || 0)}</span>
              </div>
              <div className="gt-variant-card__actions">
                <Button variant="ghost" icon="bearbeiten" aria-label={`Umbenennen: ${v}`} disabled={locked} onClick={() => open({ kind: "rename", variant: v }, v)}>
                  Umbenennen
                </Button>
                {removable ? (
                  <>
                    <Button
                      variant="ghost"
                      icon="hantel"
                      aria-label={`Eigene Übung: ${v}`} disabled={locked}
                      onClick={() => open({ kind: "split", variant: v }, exercise.name + " " + v)}
                    >
                      Eigene Übung
                    </Button>
                    <Button variant="ghost" icon="loeschen" aria-label={`Entfernen: ${v}`} disabled={locked} onClick={() => open({ kind: "remove", variant: v })}>
                      Entfernen
                    </Button>
                  </>
                ) : null}
              </div>
            </article>
          ))}
          <Button variant="ghost" icon="plus" disabled={locked} onClick={() => open({ kind: "add" })}>
            Variante hinzufügen
          </Button>
        </section>

        {archived.length ? (
          <section className="gt-variant-list">
            <h2 className="label gt-dim gt-screen__h">Archiviert</h2>
            <p className="text gt-dim">Nicht mehr in der Auswahl. Ihre Trainings zählen weiter im Verlauf und in der Statistik.</p>
            {restoreFailed ? (
              <Notice kind="error" title="Nicht zurückgeholt" action="Nochmals versuchen" onAction={() => restore(restoreFailed)}>
                {restoreFailed}: {FAILED}
              </Notice>
            ) : null}
            {archived.map((a) => (
              <article key={a.name} className="gt-card gt-variant-card gt-variant-card--archived">
                <div className="gt-variant-card__head">
                  <h3 className="title">{a.name}</h3>
                  <span className="caption gt-dim">{trainingsText(a.sessions)}</span>
                </div>
                <Button
                  variant="secondary"
                  busy={restoring === a.name}
                  disabled={busy || (restoring !== null && restoring !== a.name)}
                  aria-label={`${restoring === a.name ? "Holt zurück" : "Zurückholen"}: ${a.name}`}
                  onClick={() => restore(a.name)}
                >
                  {restoring === a.name ? "Holt zurück" : "Zurückholen"}
                </Button>
              </article>
            ))}
          </section>
        ) : null}
      </div>

      <Sheet
        open={!!sheetPanel}
        title={sheet?.title ?? ""}
        onClose={close}
        initialFocus={sheetPanel?.kind === "remove" ? "panel" : "field"}
        actions={
          sheetPanel?.kind === "remove" ? (
            <>
              <Button size="lg" variant="secondary" disabled={busy} onClick={close}>
                Behalten
              </Button>
              <Button size="lg" variant="danger" busy={busy} onClick={() => submit()}>
                Entfernen
              </Button>
            </>
          ) : (
            <Button size="lg" type="submit" form={formId} busy={busy}>
              {sheet?.submit}
            </Button>
          )
        }
      >
        <form id={formId} className="gt-sheet-form" onSubmit={submit} noValidate>
          {sheetPanel && sheetPanel.kind !== "remove" ? (
            <TextField
              label={sheetPanel.kind === "split" ? "Name der neuen Übung" : "Name der Variante"}
              value={text}
              error={fieldError ?? undefined}
              onChange={(e) => {
                setText(e.target.value);
                setFieldError(null);
              }}
            />
          ) : null}
          {sheet?.hint ? <p className="text gt-dim">{sheet.hint}</p> : null}
          {failed && sheet ? (
            <Notice kind="error" title={sheet.failed}>
              {FAILED}
            </Notice>
          ) : null}
        </form>
      </Sheet>
    </Screen>
  );
}

/** Texts per Sheet. The hints are the rules from before, word for word: they say what happens to the trainings. */
function sheetText(panel: Panel, sessions: number): { title: string; submit: string; failed: string; hint: string | null } {
  switch (panel.kind) {
    case "rename":
      return {
        title: "Variante umbenennen",
        submit: "Umbenennen",
        failed: "Nicht umbenannt",
        hint: sessions ? "Die bisherigen Trainings übernehmen den neuen Namen." : null,
      };
    case "remove":
      return {
        title: `«${panel.variant}» entfernen?`,
        submit: "Entfernen",
        failed: "Nicht entfernt",
        hint: sessions
          ? "Die Variante verschwindet aus der Auswahl. Ihre Trainings bleiben im Verlauf und in der Statistik; du kannst sie unter «Archiviert» zurückholen."
          : "Die Variante hat keine Trainings und wird entfernt.",
      };
    case "split":
      return {
        title: `«${panel.variant}» als eigene Übung`,
        submit: "Übung erstellen",
        failed: "Nicht erstellt",
        hint:
          "Neue Übung mit den Einstellungen dieser Variante und dem gleichen Foto." +
          (sessions === 1 ? " Ihr Training zieht mit." : sessions ? ` Ihre ${sessions} Trainings ziehen mit.` : "") +
          " Die Variante verschwindet aus dieser Übung.",
      };
    case "add":
      return {
        title: "Variante hinzufügen",
        submit: "Hinzufügen",
        failed: "Nicht hinzugefügt",
        hint: "Startet mit den Einstellungen der ersten Variante.",
      };
  }
}

function trainingsText(n: number): string {
  return n === 0 ? "Keine Trainings" : n === 1 ? "1 Training" : n + " Trainings";
}
