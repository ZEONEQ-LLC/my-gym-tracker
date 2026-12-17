"use client";

import { EmptyState as GtEmptyState, Notice } from "@/components/gt/shell";

/** One quiet line while data loads or when a search finds nothing. */
export function CenteredNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="text gt-dim flex min-h-[40vh] items-center justify-center text-center" role="status">
      {children}
    </div>
  );
}

/** Empty list without a next step. With a next step use EmptyState from components/gt. */
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return <GtEmptyState title={title}>{hint}</GtEmptyState>;
}

/**
 * Shown when the initial load of the user's data failed. Must be checked
 * before any "empty" / "not found" branch: without data those would otherwise
 * claim the account has nothing in it.
 */
export function LoadError({ onRetry, retrying }: { onRetry: () => void; retrying?: boolean }) {
  return (
    <Notice
      kind="error"
      title="Laden fehlgeschlagen"
      action={retrying ? "Lädt …" : "Nochmals versuchen"}
      onAction={retrying ? undefined : onRetry}
    >
      Deine Daten konnten nicht geladen werden. Prüfe die Verbindung und versuche es erneut.
    </Notice>
  );
}
