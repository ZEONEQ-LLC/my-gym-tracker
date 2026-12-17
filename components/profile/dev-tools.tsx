"use client";

// «Entwicklung» on Profil: demo data and wiping the exercises. Both replace all
// exercises of the signed-in account, so the section only exists in development
// (the page renders it behind NODE_ENV) and asks in a Sheet first.

import { useState } from "react";
import { Button } from "@/components/gt/controls";
import { Notice, Sheet } from "@/components/gt/shell";
import { useReplaceAll } from "@/lib/data/hooks";
import { seedExercises } from "@/lib/domain/seed";
import type { Profile } from "@/lib/domain/types";

type Action = "seed" | "wipe";

const QUESTION: Record<Action, { title: string; text: string; go: string; busy: string }> = {
  seed: {
    title: "Beispieldaten laden?",
    text: "Die Beispieldaten ersetzen alle Übungen und Trainings in diesem Konto. Das Profil bleibt.",
    go: "Laden",
    busy: "Lädt",
  },
  wipe: {
    title: "Alle Übungen löschen?",
    text: "Alle Übungen und Trainings in diesem Konto verschwinden. Das Profil bleibt. Das lässt sich nicht rückgängig machen.",
    go: "Löschen",
    busy: "Löscht",
  },
};

export function DevTools({ profile }: { profile: Profile }) {
  const replaceAll = useReplaceAll();
  const [asking, setAsking] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  function ask(a: Action) {
    setFailed(false);
    setAsking(a);
  }

  async function run() {
    if (!asking) return;
    setBusy(true);
    setFailed(false);
    try {
      await replaceAll({ exercises: asking === "seed" ? seedExercises() : [], profile });
      setAsking(null);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const q = asking ? QUESTION[asking] : null;

  return (
    <section className="gt-profile__section">
      <h2 className="label gt-dim">Entwicklung</h2>
      <div className="gt-card gt-profile__card">
        <p className="caption gt-dim">Nur im Entwicklungsmodus sichtbar. Wirkt auf das angemeldete Konto.</p>
        <Button variant="secondary" block onClick={() => ask("seed")}>
          Beispieldaten laden
        </Button>
        <Button variant="ghost" block icon="loeschen" onClick={() => ask("wipe")}>
          Alle Übungen löschen
        </Button>
      </div>
      <Sheet
        open={!!q}
        title={q?.title ?? ""}
        onClose={() => (busy ? undefined : setAsking(null))}
        actions={
          <>
            <Button block size="lg" variant="secondary" disabled={busy} onClick={() => setAsking(null)}>
              Behalten
            </Button>
            <Button block size="lg" variant="danger" busy={busy} onClick={run}>
              {busy ? q?.busy : q?.go}
            </Button>
          </>
        }
      >
        {failed ? (
          <Notice kind="error" title="Hat nicht geklappt">
            Prüfe die Verbindung und versuche es nochmals.
          </Notice>
        ) : (
          <p className="text">{q?.text}</p>
        )}
      </Sheet>
    </section>
  );
}
