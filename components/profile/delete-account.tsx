"use client";

// «Konto löschen»: a ghost button opens a Sheet that asks for a typed word.
// The word guards against an accidental tap; it is not a security check (any
// valid session may delete its own account, see the migration).

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button, TextField } from "@/components/gt/controls";
import { Notice, Sheet } from "@/components/gt/shell";
import { useDeleteAccount } from "@/lib/data/hooks";

const CONFIRM_WORD = "LÖSCHEN";

export function DeleteAccount() {
  const router = useRouter();
  const deleteAccount = useDeleteAccount();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wrongWord, setWrongWord] = useState(false);

  const confirmed = word.trim().toUpperCase() === CONFIRM_WORD;

  function close() {
    if (busy) return;
    setOpen(false);
    setWord("");
    setError(null);
    setWrongWord(false);
  }

  async function run() {
    if (busy) return;
    // A wrong word gets a note at the field rather than a disabled button,
    // which in the dark theme looks almost like an active one.
    if (!confirmed) {
      setWrongWord(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      router.replace("/login");
      router.refresh();
    } catch (e) {
      setBusy(false);
      // A missing migration has its own text; anything else is the connection.
      const missing = e instanceof Error && e.message.includes("Datenbank-Update");
      setError(missing ? (e as Error).message : "Dein Konto ist noch da. Prüfe die Verbindung und versuche es nochmals.");
    }
  }

  return (
    <>
      <Button variant="ghost" block icon="loeschen" onClick={() => setOpen(true)}>
        Konto löschen
      </Button>
      <Sheet
        open={open}
        title="Konto löschen?"
        onClose={close}
        actions={
          <>
            <Button block size="lg" variant="secondary" disabled={busy} onClick={close}>
              Behalten
            </Button>
            <Button block size="lg" variant="danger" type="submit" form={formId} busy={busy}>
              {busy ? "Löscht" : "Löschen"}
            </Button>
          </>
        }
      >
        <div className="gt-profile__sheet">
          <p className="text">
            Alle Übungen, Trainings und dein Profil werden sofort gelöscht. Das lässt sich nicht rückgängig machen.
          </p>
          <form
            id={formId}
            onSubmit={(e) => {
              e.preventDefault();
              void run();
            }}
          >
            <TextField
              label={`Tippe ${CONFIRM_WORD} zur Bestätigung`}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={word}
              error={wrongWord ? `Tippe ${CONFIRM_WORD}, so wie es hier steht.` : undefined}
              onChange={(e) => {
                setWord(e.target.value);
                setWrongWord(false);
              }}
            />
          </form>
          {error ? (
            <Notice kind="error" title="Konto nicht gelöscht">
              {error}
            </Notice>
          ) : null}
        </div>
      </Sheet>
    </>
  );
}
