"use client";

import { cn } from "@/lib/cn";

/** White-ish surface card with the standard border + radius. */
export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-[17px] border border-line bg-surface", className)}>{children}</div>
  );
}

/** Uppercase section label (12/700 +0.5). */
export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("fs-12 font-bold uppercase tracking-[0.5px] text-eyebrow", className)}>
      {children}
    </div>
  );
}
