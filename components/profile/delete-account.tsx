"use client";

// «Konto löschen» with an inline confirmation. Typing the word guards against
// an accidental tap; it is not a security check (any valid session may delete
// its own account, see the migration).

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/ui/fields";
import { useDeleteAccount } from "@/lib/data/hooks";

const CONFIRM_WORD = "LÖSCHEN";

export function DeleteAccount() {
  const router = useRouter();
  const deleteAccount = useDeleteAccount();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmed = word.trim().toUpperCase() === CONFIRM_WORD;

  async function run() {
    if (!confirmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      router.replace("/login");
      router.refresh();
    } catch (e) {
      setBusy(false);
      setError(e instanceof Error ? e.message : "Löschen hat nicht geklappt. Bitte nochmals versuchen.");
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-[44px] rounded-[12px] fs-14 font-bold text-neg"
      >
        Konto löschen
      </button>
    );
  }

  return (
    <form
      className="rounded-[13px] bg-fill p-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        run();
      }}
    >
      <div className="fs-15 font-bold text-ink">Konto wirklich löschen?</div>
      <p className="mt-1 fs-13 leading-snug text-ink-2">
        Alle Übungen, Trainings und dein Profil werden sofort gelöscht. Das lässt sich nicht rückgängig machen.
      </p>
      <label className="mt-3 block fs-13 text-ink-2" htmlFor="delete-confirm">
        Tippe <b className="text-ink">{CONFIRM_WORD}</b> zur Bestätigung.
      </label>
      <div className="mt-1.5">
        <TextField
          id="delete-confirm"
          autoComplete="off"
          autoCapitalize="characters"
          value={word}
          onChange={(e) => setWord(e.target.value)}
        />
      </div>
      {error ? (
        <div className="mt-2 fs-13 text-neg" role="alert">
          {error}
        </div>
      ) : null}
      <div className="mt-3 flex gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setWord("");
            setError(null);
          }}
          className="h-[44px] flex-1 rounded-[12px] bg-surface fs-14 font-bold text-ink"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={!confirmed || busy}
          className={
            "h-[44px] flex-1 rounded-[12px] fs-14 font-bold text-white " + (confirmed ? "bg-neg" : "bg-[#cfd2cf]")
          }
        >
          {busy ? "Löscht …" : "Löschen"}
        </button>
      </div>
    </form>
  );
}
