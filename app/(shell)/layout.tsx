"use client";

import { usePathname } from "next/navigation";
import { ExerciseList } from "@/components/exercise/exercise-list";
import { AppShell, type Tab } from "@/components/gt/shell";
import { InColumn } from "@/components/ui/screen";
import { useGymData } from "@/lib/data/hooks";
import { activeExercises } from "@/lib/domain/selectors";

const TABS: Tab[] = [
  { id: "uebungen", label: "Übungen", icon: "hantel", href: "/" },
  { id: "verlauf", label: "Verlauf", icon: "verlauf", href: "/verlauf" },
  { id: "profil", label: "Profil", icon: "profil", href: "/profil" },
];

// Tabbed shell: Übungen / Verlauf / Profil (Bild 08 of design v2).
// On / and every /uebung screen the layout renders the list itself and the
// route goes into AppShell's detail column. CSS alone decides by width:
// - from 1080px the column stands next to the list; on / it previews the first exercise;
// - below 1080px an open /uebung screen covers list and tab bar (like a pushed
//   screen), and on / the column is hidden.
// The list stays mounted the whole time, so its search survives (its scroll
// position is the window's and comes back with the browser's Back).
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = useGymData();
  const open = pathname.startsWith("/uebung/");
  const home = pathname === "/";
  const tab = open ? TABS[0] : (TABS.find((t) => t.href !== "/" && pathname.startsWith(t.href ?? "/")) ?? TABS[0]);
  // The column already stands while the data loads (no jump from two to three columns),
  // and only goes once an empty account is certain.
  const preview = home && (!data || activeExercises(data).length > 0);
  return (
    <AppShell
      tab={tab.id}
      tabs={TABS}
      detail={open || preview ? <InColumn.Provider value>{children}</InColumn.Provider> : undefined}
      detailOpen={open}
      detailKey={pathname}
    >
      {home || open ? <ExerciseList preview={home} /> : children}
    </AppShell>
  );
}
