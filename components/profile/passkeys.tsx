"use client";

// «Passkeys» on Profil: list, add on this device, remove after a question in a
// Sheet. Rendered only when passkeys are available (see usePasskeysAvailable).

import { useState } from "react";
import { Button } from "@/components/gt/controls";
import { Notice, Sheet } from "@/components/gt/shell";
import { useAddPasskey, usePasskeys, useRemovePasskey } from "@/lib/data/hooks";
import type { Passkey } from "@/lib/supabase/passkeys";

type Message = { kind: "error" | "success"; title: string; text: string };

export function Passkeys() {
  const { data: passkeys, isPending, isError, refetch, isFetching } = usePasskeys();
  const addPasskey = useAddPasskey();
  const removePasskey = useRemovePasskey();
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [asking, setAsking] = useState<Passkey | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeFailed, setRemoveFailed] = useState(false);

  async function add() {
    setAdding(true);
    setMessage(null);
    const result = await addPasskey();
    setAdding(false);
    if (result.status === "ok")
      setMessage({ kind: "success", title: "Passkey gesichert", text: "Ab jetzt kannst du dich damit anmelden." });
    else if (result.status === "expired")
      setMessage({ kind: "error", title: "Passkey nicht gesichert", text: "Das hat zu lange gedauert. Versuche es nochmals." });
    else if (result.status === "error") setMessage({ kind: "error", title: "Passkey nicht gesichert", text: result.message });
    // cancelled: the user closed the dialog, nothing to say.
  }

  function ask(p: Passkey) {
    setMessage(null);
    setRemoveFailed(false);
    setAsking(p);
  }

  async function remove() {
    if (!asking) return;
    setRemoving(true);
    setRemoveFailed(false);
    try {
      await removePasskey(asking.id);
      setAsking(null);
    } catch {
      setRemoveFailed(true);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <section className="gt-profile__section">
      <h2 className="label gt-dim">Passkeys</h2>
      <div className="gt-card gt-profile__card">
        <p className="text">
          Mit einem Passkey meldest du dich mit Face ID, Fingerabdruck oder der Gerätesperre an, ohne Passwort. Dein
          Passwort bleibt gültig.
        </p>

        {isPending ? (
          <p className="caption gt-dim" role="status">
            Lädt …
          </p>
        ) : isError ? null : passkeys.length > 0 ? (
          <ul className="gt-profile__keys">
            {passkeys.map((p) => (
              <li key={p.id} className="gt-row">
                <div className="gt-profile__key">
                  <p className="label">{p.name}</p>
                  <p className="caption gt-dim">
                    {`Erstellt am ${fmtTimestamp(p.createdAt)}`}
                    {p.lastUsedAt ? `, zuletzt benutzt am ${fmtTimestamp(p.lastUsedAt)}` : ""}
                  </p>
                </div>
                <button type="button" className="gt-link label" onClick={() => ask(p)} aria-label={`${p.name} entfernen`}>
                  Entfernen
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <Button variant="secondary" icon="passkey" block busy={adding} onClick={add}>
          {adding ? "Wartet auf das Gerät" : "Passkey hinzufügen"}
        </Button>
      </div>

      {isError ? (
        <Notice
          kind="error"
          title="Passkeys nicht geladen"
          action={isFetching ? "Lädt …" : "Nochmals versuchen"}
          onAction={isFetching ? undefined : () => refetch()}
        >
          Prüfe die Verbindung.
        </Notice>
      ) : null}
      {message ? (
        <Notice kind={message.kind} title={message.title}>
          {message.text}
        </Notice>
      ) : null}

      <Sheet
        open={!!asking}
        title="Passkey entfernen?"
        onClose={() => (removing ? undefined : setAsking(null))}
        actions={
          <>
            <Button block size="lg" variant="secondary" disabled={removing} onClick={() => setAsking(null)}>
              Behalten
            </Button>
            <Button block size="lg" variant="danger" busy={removing} onClick={remove}>
              {removing ? "Entfernt" : "Entfernen"}
            </Button>
          </>
        }
      >
        <div className="gt-profile__sheet">
          {removeFailed ? (
            <Notice kind="error" title="Entfernen hat nicht geklappt">
              Der Passkey ist noch da. Prüfe die Verbindung und versuche es nochmals.
            </Notice>
          ) : (
            <p className="text">
              {`Mit «${asking?.name ?? ""}» kannst du dich danach nicht mehr anmelden. Auf dem Gerät bleibt der Passkey gespeichert, bis du ihn dort in den Passwort-Einstellungen löschst.`}
            </p>
          )}
        </div>
      </Sheet>
    </section>
  );
}

/** Supabase timestamp (UTC) as a local date, e.g. "11. Dezember 2026". */
function fmtTimestamp(ts: string): string {
  return new Date(ts).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" });
}
