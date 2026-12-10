"use client";

// Shell for the public legal pages. Back returns to the previous page when it
// was a page of this app; opened from outside (link, new tab), it goes to the
// app instead (signed-out users land on /login).

import { useRouter } from "next/navigation";
import { Screen, ScreenHeader } from "@/components/ui/screen";

export function LegalScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  function back() {
    // Reached by client-side navigation if the document was loaded for another
    // path (document.referrer does not change on client-side navigation).
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const loadedHere = !nav || new URL(nav.name).pathname === window.location.pathname;
    const fromApp = !loadedHere || document.referrer.startsWith(window.location.origin + "/");
    if (fromApp && window.history.length > 1) router.back();
    else router.replace("/");
  }
  return (
    <Screen>
      <ScreenHeader title={title} onBack={back} />
      <article className="flex-1 px-[22px] pt-2 pb-12 fs-14 leading-relaxed text-ink-2">{children}</article>
    </Screen>
  );
}
