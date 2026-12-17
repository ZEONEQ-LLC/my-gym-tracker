"use client";

// Shared by Einstellungen and Neue Übung (Paket 4): the machine's properties
// as rails or text fields, edited in one Sheet, and the target as two steppers.

import { useId, useRef, useState } from "react";
import { Button, IconButton, Stepper, TextField } from "@/components/gt/controls";
import { SettingRail } from "@/components/gt/settings";
import { Sheet } from "@/components/gt/shell";
import {
  paramNameError,
  parseTarget,
  RAIL_POSITIONS,
  withParamRemoved,
  withParamSaved,
  withParamValue,
  type ParamDraft,
} from "@/lib/domain/drafts";
import { DEFAULT_TARGET_REPS, DEFAULT_TARGET_SETS } from "@/lib/domain/types";

type Edit = { id: string | null; name: string; value: string; error: string | null };

/**
 * setRows takes an updater: rail drags fire many changes in a row, and each
 * must build on the one before.
 */
export function SettingsFields({ rows, setRows, heading }: {
  rows: ParamDraft[];
  setRows: (fn: (rows: ParamDraft[]) => ParamDraft[]) => void;
  heading?: string;
}) {
  const [edit, setEdit] = useState<Edit | null>(null);
  const formId = useId();
  const card = useRef<HTMLDivElement>(null);

  const open = (r: ParamDraft | null) =>
    setEdit(r ? { id: r.id, name: r.name, value: r.value, error: null } : { id: null, name: "", value: "", error: null });
  const change = (id: string, value: string) => setRows((rs) => withParamValue(rs, id, value));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    const error = paramNameError(rows, edit.name, edit.id);
    if (error) return setEdit({ ...edit, error });
    setRows((rs) => withParamSaved(rs, edit));
    setEdit(null);
  }
  function remove() {
    const id = edit?.id;
    if (id) setRows((rs) => withParamRemoved(rs, id));
    setEdit(null);
    // The pencil that opened the Sheet is gone with its row: focus «Eigenschaft hinzufügen» instead of the page.
    requestAnimationFrame(() => card.current?.querySelector<HTMLElement>(":scope > .gt-btn")?.focus());
  }

  return (
    <section>
      {heading ? <h2 className="label gt-dim gt-screen__h">{heading}</h2> : null}
      <div ref={card} className="gt-card gt-card--rails">
        {rows.length === 0 ? (
          <p className="caption gt-dim">Was du am Gerät einstellst, zum Beispiel Sitz 4 oder Griff breit.</p>
        ) : null}
        {rows.map((r) =>
          r.scale === "text" ? (
            <div key={r.id} className="gt-param">
              <TextField label={r.name} value={r.value} onChange={(e) => change(r.id, e.target.value)} />
              <IconButton icon="bearbeiten" label={`${r.name} bearbeiten`} onClick={() => open(r)} />
            </div>
          ) : (
            <SettingRail
              key={r.id}
              name={r.name}
              positions={[...RAIL_POSITIONS[r.scale]]}
              value={r.value}
              onChange={(v) => change(r.id, v)}
              onEdit={() => open(r)}
            />
          ),
        )}
        <Button variant="ghost" icon="plus" onClick={() => open(null)}>
          Eigenschaft hinzufügen
        </Button>
      </div>

      <Sheet
        open={!!edit}
        title={edit?.id ? "Eigenschaft bearbeiten" : "Eigenschaft hinzufügen"}
        onClose={() => setEdit(null)}
        initialFocus="field"
        actions={
          <>
            {edit?.id ? (
              <Button variant="ghost" icon="loeschen" onClick={remove}>
                Entfernen
              </Button>
            ) : null}
            <Button size="lg" type="submit" form={formId}>
              Übernehmen
            </Button>
          </>
        }
      >
        <form id={formId} className="gt-sheet-form" onSubmit={submit} noValidate>
          <TextField
            label="Name der Eigenschaft"
            placeholder="Sitz"
            value={edit?.name ?? ""}
            error={edit?.error ?? undefined}
            onChange={(e) => setEdit((d) => d && { ...d, name: e.target.value, error: null })}
          />
          <TextField
            label="Wert"
            placeholder="4"
            hint="1 bis 10 oder A bis H gibt eine Schiene, alles andere ein Textfeld."
            value={edit?.value ?? ""}
            onChange={(e) => setEdit((d) => d && { ...d, value: e.target.value })}
          />
        </form>
      </Sheet>
    </section>
  );
}

/** «Ziel»: sets 1–10, reps 1–50. The draft keeps strings. */
export function GoalFields({ sets, reps, onChange }: {
  sets: string;
  reps: string;
  onChange: (patch: { targetSets?: string; targetReps?: string }) => void;
}) {
  return (
    <section>
      <h2 className="label gt-dim gt-screen__h">Ziel</h2>
      <div className="gt-two">
        <Stepper label="Sätze" value={parseTarget(sets, DEFAULT_TARGET_SETS)} min={1} max={10} onChange={(n) => onChange({ targetSets: String(n) })} />
        <Stepper label="Wdh" value={parseTarget(reps, DEFAULT_TARGET_REPS)} min={1} max={50} onChange={(n) => onChange({ targetReps: String(n) })} />
      </div>
    </section>
  );
}
