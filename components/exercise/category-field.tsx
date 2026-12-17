"use client";

// «Kategorie» on Neue Übung and Einstellungen: the 7 given categories, then the
// user's own ones in use, then «Eigene …» with a field.

import { ChoiceChips, TextField } from "@/components/gt/controls";
import { CUSTOM_CATEGORY, type CategoryDraft } from "@/lib/domain/drafts";

export function CategoryField({ options, value, onChange, error }: {
  /** groupOrder(...) of all exercises, without «Eigene …». */
  options: string[];
  value: CategoryDraft;
  onChange: (next: CategoryDraft) => void;
  error?: string | null;
}) {
  return (
    <section className="gt-category">
      <h2 className="label gt-dim gt-screen__h">Kategorie</h2>
      <ChoiceChips label="Kategorie" options={[...options, CUSTOM_CATEGORY]} value={value.choice} onChange={(choice) => onChange({ ...value, choice })} />
      {value.choice === CUSTOM_CATEGORY ? (
        <TextField
          label="Eigene Kategorie"
          placeholder="Dehnen"
          value={value.custom}
          error={error ?? undefined}
          onChange={(e) => onChange({ ...value, custom: e.target.value })}
        />
      ) : null}
    </section>
  );
}
