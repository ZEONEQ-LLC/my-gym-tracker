"use client";

import { cn } from "@/lib/cn";

/** Uppercase section label (12/700 +0.5). */
export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("fs-12 font-bold uppercase tracking-[0.5px] text-eyebrow", className)}>
      {children}
    </div>
  );
}
