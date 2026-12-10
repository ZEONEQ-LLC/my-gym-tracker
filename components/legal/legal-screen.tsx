"use client";

// Shell for the public legal pages. Back goes to the previous page if there is
// one in this tab, otherwise to the app (signed-out users land on /login).

import { useRouter } from "next/navigation";
import { Screen, ScreenHeader } from "@/components/ui/screen";

export function LegalScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  function back() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }
  return (
    <Screen>
      <ScreenHeader title={title} onBack={back} />
      <article className="flex-1 px-[22px] pt-2 pb-12 fs-14 leading-relaxed text-ink-2">{children}</article>
    </Screen>
  );
}
