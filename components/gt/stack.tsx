"use client";

import * as React from "react";
import { clamp, cx, fmtKg, loadAxes, tick } from "./lib";

/** kg-Zahl, deren Schriftstärke dem Gewicht folgt. `max` ist die Bestleistung der Übung. */
export function LoadNumber({ kg, max, min = 0, size = "md", unit = true, className }: {
  kg: number; max: number; min?: number; size?: "sm" | "md" | "lg" | "xl"; unit?: boolean; className?: string;
}) {
  const t = max > min ? (kg - min) / (max - min) : 1;
  const floor = size === "sm" ? 0.35 : size === "md" ? 0.8 : size === "lg" ? 0.45 : 0.15;
  return (
    <span className={cx("gt-load gt-num", `num-${size}`, className)}>
      <span style={loadAxes(t, floor)}>{fmtKg(kg)}</span>
      {unit ? <small>{" "}kg</small> : null}
    </span>
  );
}

/** Gewichte eines Stapels: von, bis, Schritt. */
export const stackOf = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

/**
 * Gewichtsstapel mit Steck-Pin. Ziehen am Pin, Tippen auf eine Platte oder Pfeiltasten.
 * Alles über dem Pin hebt sich.
 */
export function PinStack({ weights, value, onChange, label = "Gewicht", plateHeight = 24, pinSide = "right", lift = 12, room, rods, onSet, className, numbersEvery = 1 }: {
  weights: number[];
  value: number;
  onChange: (kg: number) => void;
  label?: string;
  /** Höhe einer Platte in px. */
  plateHeight?: number;
  pinSide?: "left" | "right";
  /** Hub in px, wenn der Pin steckt. */
  lift?: number;
  /** Platz über dem Stapel in px; mindestens so viel wie der grösste Hub. */
  room?: number;
  /** Führungsstangen zeigen (Landingpage). */
  rods?: boolean;
  /** Pin losgelassen: Moment für Staub oder Rückmeldung. */
  onSet?: (kg: number) => void;
  className?: string;
  /** Nur jede n-te Platte beschriften, wenn sie sehr flach sind. */
  numbersEvery?: number;
}) {
  const top = room ?? lift;
  const box = React.useRef<HTMLDivElement>(null);
  const grab = React.useRef(0);
  const [drag, setDrag] = React.useState(false);
  const idx = weights.reduce((b, w, i) => (Math.abs(w - value) < Math.abs(weights[b] - value) ? i : b), 0);
  const cur = React.useRef(idx);
  React.useLayoutEffect(() => { cur.current = idx; });
  const pick = (i: number) => {
    const n = Math.round(clamp(i, 0, weights.length - 1));
    if (n !== cur.current) { cur.current = n; tick(); onChange(weights[n]); }
  };
  const fromY = (y: number) => {
    const r = box.current!.getBoundingClientRect();
    const scale = r.height / box.current!.offsetHeight || 1;
    return ((y - r.top) / scale - top - plateHeight / 2) / (plateHeight + 3);
  };
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    box.current?.focus({ preventScroll: true });
    /* Der gehobene Pin sitzt höher als sein Loch: den Griffpunkt merken, höchstens eine halbe Platte. */
    grab.current = clamp(fromY(e.clientY) - cur.current, -0.5, 0.5);
    setDrag(true);
  };
  const up = () => { if (drag) { setDrag(false); onSet?.(weights[cur.current]); } };
  const key = (e: React.KeyboardEvent) => {
    const d: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 4, PageUp: -4 };
    if (e.key in d) { e.preventDefault(); pick(idx + d[e.key]); onSet?.(weights[cur.current]); }
    if (e.key === "Home") { e.preventDefault(); pick(0); }
    if (e.key === "End") { e.preventDefault(); pick(weights.length - 1); }
  };
  const max = weights[weights.length - 1];
  const min = weights[0];
  return (
    <div
      ref={box} tabIndex={0} role="slider" aria-label={label} aria-orientation="vertical"
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={weights[idx]} aria-valuetext={`${fmtKg(weights[idx])} kg`}
      onKeyDown={key}
      className={cx("gt-stack", `gt-stack--${pinSide}`, drag && "is-drag", rods && "gt-stack--rods", className)}
      style={{ "--ph": plateHeight + "px", "--lift": lift + "px", "--room": top + "px", "--i": idx } as React.CSSProperties}
    >
      {rods ? <span className="gt-stack__rods" aria-hidden /> : null}
      {weights.map((w, i) => (
        <div key={w} className="gt-plate" data-on={i <= idx || undefined}
          onClick={() => { pick(i); onSet?.(weights[i]); }}>
          {i % numbersEvery === 0 || i === idx
            ? <span className="gt-num" style={loadAxes((w - min) / (max - min || 1), plateHeight < 30 ? 0.8 : 0)}>{fmtKg(w)}</span>
            : <span />}
          <i className="gt-plate__hole" aria-hidden />
        </div>
      ))}
      <span className="gt-pin" aria-hidden onPointerDown={down} onPointerMove={(e) => drag && pick(fromY(e.clientY) - grab.current)} onPointerUp={up} onPointerCancel={up}>
        <i className="gt-pin__rod" /><i className="gt-pin__knob" />
      </span>
    </div>
  );
}
