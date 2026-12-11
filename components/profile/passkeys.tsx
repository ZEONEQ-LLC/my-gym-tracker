"use client";

// «Passkeys» in Profil: list, add on this device, remove (inline confirm).
// Rendered only when passkeys are available (see usePasskeysAvailable).

import { useState } from "react";
import { useAddPasskey, usePasskeys, useRemovePasskey } from "@/lib/data/hooks";
import type { Passkey } from "@/lib/supabase/passkeys";

export function Passkeys() {
  const { data: passkeys, isPending, isError, refetch, isFetching } = usePasskeys();
  const addPasskey = useAddPasskey();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function add() {
    setAdding(true);
    setError(null);
    setInfo(null);
    const result = await addPasskey();
    setAdding(false);
    if (result.status === "ok") setInfo("Passkey gespeichert. Ab jetzt kannst du dich damit anmelden.");
    else if (result.status === "expired") setError("Das hat zu lange gedauert. Bitte nochmals versuchen.");
    else if (result.status === "error") setError(result.message);
    // cancelled: the user closed the dialog, nothing to say.
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="fs-13.5 leading-snug text-ink-2">
        Mit einem Passkey meldest du dich mit Face ID, Fingerabdruck oder der Gerätesperre an, ohne Passwort. Dein
        Passwort bleibt gültig.
      </p>

      {isPending ? (
        <div className="fs-13.5 text-ink-2">Lädt …</div>
      ) : isError ? (
        <div className="fs-13.5 text-neg" role="alert">
          Passkeys konnten nicht geladen werden.{" "}
          <button type="button" onClick={() => refetch()} disabled={isFetching} className="font-bold underline">
            Nochmals versuchen
          </button>
        </div>
      ) : passkeys.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {passkeys.map((p) => (
            <PasskeyRow key={p.id} passkey={p} onError={setError} />
          ))}
        </ul>
      ) : null}

      {error ? (
        <div
          className="rounded-[12px] px-3.5 py-3 fs-13.5 leading-snug"
          style={{ color: "#b0473b", background: "#f7e9e6" }}
          role="alert"
        >
          {error}
        </div>
      ) : null}
      {info ? (
        <div className="rounded-[12px] bg-accent-soft px-3.5 py-3 fs-13.5 leading-snug text-accent" role="status">
          {info}
        </div>
      ) : null}

      <button
        type="button"
        onClick={add}
        disabled={adding}
        className="h-[44px] rounded-[12px] border border-line fs-14 font-bold text-ink"
      >
        {adding ? "Bitte warten …" : "Passkey hinzufügen"}
      </button>
    </div>
  );
}

function PasskeyRow({ passkey, onError }: { passkey: Passkey; onError: (message: string | null) => void }) {
  const removePasskey = useRemovePasskey();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    onError(null);
    try {
      await removePasskey(passkey.id);
    } catch (e) {
      setBusy(false);
      onError(e instanceof Error ? e.message : "Entfernen hat nicht geklappt. Bitte nochmals versuchen.");
    }
  }

  return (
    <li className="rounded-[12px] bg-fill px-3.5 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate fs-14 font-bold text-ink">{passkey.name}</div>
          <div className="fs-12.5 text-ink-2">
            Erstellt am {fmtTimestamp(passkey.createdAt)}
            {passkey.lastUsedAt ? `, zuletzt benutzt am ${fmtTimestamp(passkey.lastUsedAt)}` : ""}
          </div>
        </div>
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="shrink-0 fs-13 font-bold text-neg"
            aria-label={`${passkey.name} entfernen`}
          >
            Entfernen
          </button>
        ) : null}
      </div>
      {confirming ? (
        <div className="mt-2.5">
          <p className="fs-13 leading-snug text-ink-2">
            Mit diesem Passkey kannst du dich danach nicht mehr anmelden. Auf dem Gerät bleibt er gespeichert, bis du
            ihn in dessen Passwort-Einstellungen löschst.
          </p>
          <div className="mt-2.5 flex gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(false)}
              className="h-[40px] flex-1 rounded-[11px] bg-surface fs-13.5 font-bold text-ink"
            >
              Abbrechen
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="h-[40px] flex-1 rounded-[11px] bg-neg fs-13.5 font-bold text-white"
            >
              {busy ? "Entfernt …" : "Entfernen"}
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** Supabase timestamp (UTC) as a local date, e.g. "11. Dezember 2026". */
function fmtTimestamp(ts: string): string {
  return new Date(ts).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" });
}
