"use client";

import * as React from "react";
import { Icon } from "./controls";
import { cx, fmtKg } from "./lib";
import { LoadNumber } from "./stack";

/** Kennzahl als Platte: links die Worte, rechts die Zahl. */
export function StatRow({ value, label, children }: { value: React.ReactNode; label: string; children?: React.ReactNode }) {
  return <div className="gt-stat"><span className="text">{label}</span><span className="gt-stat__end"><span className="num-lg gt-num">{value}</span>{children}</span></div>;
}

/** Veränderung seit dem ersten Training. Immer Pfeil und Wort, nie Farbe allein. */
export function DeltaChip({ kind, children }: { kind: "up" | "down" | "hold" | "new"; children: React.ReactNode }) {
  const icon = { up: "steigt", down: "sinkt", hold: "gehalten", new: "plus" }[kind];
  // Screenreader hören die Richtung als Wort: «plus 15 kg», «minus 5 kg».
  const spoken = kind === "up" ? "plus" : kind === "down" ? "minus" : undefined;
  return <span className={cx("gt-delta label", `gt-delta--${kind}`)}><Icon name={icon} size={16} strokeWidth={2.6} title={spoken} />{children}</span>;
}

/** Höchstes Gewicht der letzten Trainings. Jeder Balken ist ein Plattenstapel, Nulllinie unten. */
export function ProgressBars({ bars, plate = 5, height = 150 }: {
  bars: { label: string; kg: number }[];
  /** kg pro Platte im Balken. */
  plate?: number;
  height?: number;
}) {
  const max = Math.max(...bars.map((b) => b.kg), 1);
  /* Leichteste gezeigte Zahl minus eine Platte: So sieht man den Unterschied zwischen den Trainings. */
  const min = Math.max(0, Math.min(...bars.map((b) => b.kg)) - plate);
  return (
    <div className="gt-bars" role="img" aria-label={"Höchstes Gewicht: " + bars.map((b) => `${b.label} ${fmtKg(b.kg)} kg`).join(", ")}>
      {bars.map((b, i) => (
        <div key={i} className="gt-bars__col" data-now={i === bars.length - 1 || undefined}>
          <LoadNumber kg={b.kg} min={min} max={max} size="sm" unit={false} />
          <span className="gt-bars__bar" style={{ height: (b.kg / max) * height, "--pl": (plate / max) * height + "px", "--d": i * 45 + "ms" } as React.CSSProperties} />
          <span className="micro">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Trainingstage pro Woche als Löcher, in denen Pins stecken. Die Linie ist das Wochenziel. */
export function WeekRhythm({ weeks, goal = 2, rows = 4 }: {
  weeks: { label: string; count: number }[]; goal?: number; rows?: number;
}) {
  return (
    <div className="gt-weeks" style={{ "--rows": rows, "--goal": goal } as React.CSSProperties} role="img"
      aria-label={`Trainingstage pro Woche, Ziel ${goal}: ` + weeks.map((w) => `${w.label} ${w.count}`).join(", ")}>
      <span className="gt-weeks__goal micro"><span>Ziel {goal}</span></span>
      {weeks.map((w, i) => (
        <div key={w.label} className="gt-weeks__col" data-now={i === weeks.length - 1 || undefined}>
          {Array.from({ length: rows }, (_, r) => <i key={r} data-on={rows - r <= w.count || undefined} />)}
          <span className="micro">{w.label}</span>
        </div>
      ))}
    </div>
  );
}
