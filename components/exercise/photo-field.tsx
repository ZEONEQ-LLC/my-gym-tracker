"use client";

// Photo while creating an exercise: only the draft changes, nothing is saved here.
// Tapping an existing photo opens a Sheet with «Ersetzen» and «Entfernen», as on the Gerät screen.

import { useRef, useState } from "react";
import { Button } from "@/components/gt/controls";
import { PhotoSlot } from "@/components/gt/settings";
import { Notice, Sheet } from "@/components/gt/shell";
import { downscaleImage } from "@/lib/photo";

export function PhotoField({ value, onChange }: { value: string | null; onChange: (photo: string | null) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [sheet, setSheet] = useState(false);
  const [error, setError] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSheet(false);
    try {
      onChange(await downscaleImage(file));
      setError(false);
    } catch {
      setError(true);
    }
  }

  return (
    <section className="gt-photo-field">
      <div className="gt-photo-field__row">
        <PhotoSlot
          src={value}
          alt="Foto vom Gerät"
          size={72}
          onPick={() => (value ? setSheet(true) : fileRef.current?.click())}
          label={value ? "Foto vom Gerät" : "Foto aufnehmen"}
        />
        <p className="caption gt-dim">Foto vom Gerät, wenn du magst.</p>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
      {error ? (
        <Notice kind="error" title="Foto nicht übernommen">
          Dieses Bild lässt sich nicht lesen. Nimm ein Foto im Format JPEG, PNG oder HEIC.
        </Notice>
      ) : null}
      <Sheet
        open={sheet}
        title="Foto vom Gerät"
        onClose={() => setSheet(false)}
        actions={
          <>
            <Button size="lg" variant="secondary" icon="kamera" onClick={() => fileRef.current?.click()}>
              Ersetzen
            </Button>
            <Button size="lg" variant="danger" icon="loeschen" onClick={() => { onChange(null); setSheet(false); }}>
              Entfernen
            </Button>
          </>
        }
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL from the draft
          <img className="gt-photo-view" src={value} alt="Foto vom Gerät" />
        ) : null}
      </Sheet>
    </section>
  );
}
