"use client";

// Shell for the public legal pages. Back returns to the previous page when it
// was a page of this app; opened from outside (link, new tab), it goes to the
// app instead (signed-out users land on the landing page).

import { Screen, ScreenHeader } from "@/components/ui/screen";

export function LegalScreen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Screen>
      <ScreenHeader title={title} />
      <article className="text flex flex-1 flex-col gap-7 pt-2 pb-12">{children}</article>
    </Screen>
  );
}
