"use client";

export function CenteredNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center px-6 text-center fs-14 text-ink-2">
      {children}
    </div>
  );
}

/** Empty-state block (icon-free, used on list/history when there is no data). */
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mt-8 rounded-[17px] border border-dashed bg-surface px-6 py-10 text-center" style={{ borderColor: "#cfccc3" }}>
      <div className="fs-15 font-bold text-ink">{title}</div>
      {hint ? <div className="mt-1 fs-13 leading-snug text-ink-2">{hint}</div> : null}
    </div>
  );
}

/**
 * Shown when the initial load of the user's data failed. Must be checked
 * before any "empty" / "not found" branch: without data those would otherwise
 * claim the account has nothing in it.
 */
export function LoadError({ onRetry, retrying }: { onRetry: () => void; retrying?: boolean }) {
  return (
    <div role="alert" className="flex min-h-[40vh] flex-col items-center justify-center px-6 text-center">
      <div className="fs-16 font-bold text-ink">Laden fehlgeschlagen</div>
      <div className="mt-1 fs-13 leading-snug text-ink-2">
        Deine Daten konnten nicht geladen werden. Prüfe die Verbindung und versuche es erneut.
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="mt-4 min-h-[44px] rounded-[12px] bg-accent px-5 py-2 fs-14 font-bold text-white disabled:opacity-60"
      >
        {retrying ? "Lädt …" : "Nochmals versuchen"}
      </button>
    </div>
  );
}
