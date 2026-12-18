"use client";

// The screen shared by «Training eintragen» and «Training bearbeiten»: header
// with the date behind the calendar button, variants, the sets as SetRow with
// one active set (−2.5, +2.5, «Stapel»), the note and «Sichern» with busy and
// error states. The parent owns the draft and decides what a variant switch
// does (re-prefill when logging, keep the sets when editing).

import { useEffect, useRef, useState } from "react";
import { Button, ChoiceChips, IconButton, SegmentedControl, TextField } from "@/components/gt/controls";
import { Notice, Sheet } from "@/components/gt/shell";
import { LoadNumber, PinStack, stackOf } from "@/components/gt/stack";
import { SetRow } from "@/components/gt/training";
import { Screen, ScreenHeader } from "@/components/ui/screen";
import { StickyCta } from "@/components/ui/sticky-cta";
import type { LogDraft } from "@/lib/domain/drafts";
import { sessionDayText } from "@/lib/domain/selectors";

type Props = {
  title: string;
  exerciseName: string;
  variants: string[] | null;
  variantKey: string;
  onVariantChange: (v: string) => void;
  draft: LogDraft;
  setDraft: React.Dispatch<React.SetStateAction<LogDraft>>;
  /** Own best top weight in this exercise or variant. */
  best: number;
  canSave: boolean;
  saving: boolean;
  /** Last save failed: the inputs stay, a Notice offers to try again. */
  failed: boolean;
  onSave: () => void;
};

const num = (s: string) => {
  const v = parseFloat(String(s).replace(",", "."));
  return Number.isFinite(v) ? v : 0;
};

/** Top of the stack in the sheet: 75 kg or 1.5 × the best, rounded to 5. */
function stackTop(best: number) {
  return Math.max(75, Math.round((best * 1.5) / 5) * 5);
}

export function SessionScreen({
  title,
  exerciseName,
  variants,
  variantKey,
  onVariantChange,
  draft,
  setDraft,
  best,
  canSave,
  saving,
  failed,
  onSave,
}: Props) {
  const [activeRaw, setActive] = useState(0);
  // A variant switch can rebuild the sets with fewer rows; stay on the last.
  const active = Math.min(activeRaw, draft.sets.length - 1);
  const [stackOpen, setStackOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const pick = useRef<HTMLDivElement>(null);
  const failNotice = useRef<HTMLDivElement>(null);

  // A failed save shows its Notice below the note; bring it into view, or the
  // tap on «Sichern» looks like it did nothing.
  useEffect(() => {
    if (failed) failNotice.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [failed]);

  // When the stack opens, the pin sits in the middle of the sheet, even if the
  // stack is taller than the sheet.
  useEffect(() => {
    if (!stackOpen) return;
    const frame = requestAnimationFrame(() => {
      const body = pick.current?.closest<HTMLElement>(".gt-sheet__body");
      const pin = pick.current?.querySelector<HTMLElement>(".gt-pin");
      if (body && pin) {
        body.scrollTop += pin.getBoundingClientRect().top - body.getBoundingClientRect().top - body.clientHeight / 2;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [stackOpen]);

  function setSet(i: number, next: { reps: string; weight: string }) {
    setDraft((d) => ({ ...d, sets: d.sets.map((s, k) => (k === i ? next : s)) }));
  }
  function addSet() {
    setDraft((d) => {
      const last = d.sets[d.sets.length - 1];
      return { ...d, sets: [...d.sets, last ? { ...last } : { reps: "", weight: "" }] };
    });
    setActive(draft.sets.length);
  }
  function removeSet(i: number) {
    setDraft((d) => (d.sets.length <= 1 ? d : { ...d, sets: d.sets.filter((_, k) => k !== i) }));
    setActive(Math.max(0, Math.min(i, draft.sets.length - 2)));
  }

  const day = sessionDayText(draft.date);
  const activeKg = num(draft.sets[active]?.weight ?? "");
  const Variants = variants && variants.length > 3 ? ChoiceChips : SegmentedControl;

  return (
    <Screen>
      <ScreenHeader
        title={title}
        subtitle={`${exerciseName}, ${day}`}
        backLabel="Abbrechen"
        right={<IconButton icon="kalender" label={`Datum ändern, ${day}`} tone="fill" onClick={() => setDateOpen(true)} />}
      />

      {variants ? <Variants label="Variante" options={variants} value={variantKey} onChange={onVariantChange} /> : null}

      <section>
        <h2 className="label gt-screen__h">Sätze</h2>
        <div className="gt-list">
          {draft.sets.map((s, i) => (
            <SetRow
              key={i}
              index={i + 1}
              reps={s.reps}
              weight={s.weight}
              max={Math.max(best, num(s.weight))}
              active={active === i}
              onFocus={() => setActive(i)}
              onChange={(next) => setSet(i, next)}
              onPickWeight={() => setStackOpen(true)}
              onRemove={draft.sets.length > 1 ? () => removeSet(i) : undefined}
            />
          ))}
          <Button variant="secondary" block icon="plus" onClick={addSet}>
            Satz hinzufügen
          </Button>
        </div>
      </section>

      <TextField
        label="Was soll beim nächsten Mal anders sein?"
        multiline
        value={draft.note}
        onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
      />

      {failed ? (
        <div ref={failNotice} style={{ scrollMarginBottom: 120 }}>
          <Notice kind="error" title="Sichern hat nicht geklappt" action="Nochmals versuchen" onAction={onSave}>
            Deine Eingaben bleiben stehen. Prüfe die Verbindung.
          </Notice>
        </div>
      ) : null}

      <StickyCta onClick={onSave} disabled={!canSave && !saving} busy={saving}>
        {saving ? "Sichert" : "Sichern"}
      </StickyCta>

      <Sheet
        open={stackOpen}
        title={`Satz ${active + 1}`}
        aside={<LoadNumber kg={activeKg} max={Math.max(best, activeKg)} size="lg" />}
        onClose={() => setStackOpen(false)}
        actions={
          <Button block size="lg" onClick={() => setStackOpen(false)}>
            Übernehmen
          </Button>
        }
      >
        <div ref={pick} className="gt-pick">
          <PinStack
            weights={stackOf(5, stackTop(best), 5)}
            value={activeKg}
            plateHeight={24}
            lift={12}
            onChange={(w) => {
              const cur = draft.sets[active];
              if (cur) setSet(active, { ...cur, weight: String(w) });
            }}
          />
        </div>
      </Sheet>

      <Sheet
        open={dateOpen}
        title="Datum"
        onClose={() => setDateOpen(false)}
        actions={
          <Button block size="lg" variant="secondary" onClick={() => setDateOpen(false)}>
            Fertig
          </Button>
        }
      >
        <TextField
          label="Trainiert am"
          type="date"
          value={draft.date}
          onChange={(e) => e.target.value && setDraft((d) => ({ ...d, date: e.target.value }))}
        />
      </Sheet>
    </Screen>
  );
}
