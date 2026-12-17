"use client";

import type { WeekBarVM } from "@/lib/domain/selectors";

// Sizes to its content (no fixed height): bars are at most 100px (vmProgress)
// plus the value and date labels. Replaced by gt's WeekRhythm in package 5.

/** Weekly consistency chart on the history tab (last 8 weeks). */
export function WeekBars({ weeks }: { weeks: WeekBarVM[] }) {
  return (
    <div className="flex items-end justify-between gap-1.5">
      {weeks.map((w, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
          <span
            className="font-mono fs-11 font-semibold"
            style={{ color: "var(--ink-2)" }}
          >
            {w.count}
          </span>
          <div
            className="w-full rounded-t-[5px]"
            style={{
              height: w.h,
              background: w.empty ? "var(--app)" : w.reached ? "var(--accent)" : "var(--line)",
            }}
          />
          <span
            className="fs-10"
            style={{ color: w.isCurrent ? "var(--ink)" : "var(--ink-2)", fontWeight: w.isCurrent ? 700 : 400 }}
          >
            {w.label}
          </span>
        </div>
      ))}
    </div>
  );
}
