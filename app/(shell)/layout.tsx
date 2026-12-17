"use client";

import { usePathname } from "next/navigation";
import { AppShell, type Tab } from "@/components/gt/shell";

const TABS: Tab[] = [
  { id: "uebungen", label: "Übungen", icon: "hantel", href: "/" },
  { id: "verlauf", label: "Verlauf", icon: "verlauf", href: "/verlauf" },
  { id: "profil", label: "Profil", icon: "profil", href: "/profil" },
];

// Tabbed shell: Übungen / Verlauf / Profil. Pushed sub-screens (under /uebung)
// live outside this group and therefore render without the tab bar.
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const tab = TABS.find((t) => t.href !== "/" && pathname.startsWith(t.href ?? "/")) ?? TABS[0];
  return (
    <AppShell tab={tab.id} tabs={TABS}>
      {children}
    </AppShell>
  );
}
