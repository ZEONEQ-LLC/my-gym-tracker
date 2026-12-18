"use client";

import * as React from "react";
import { Icon } from "./controls";
import { clamp, cx, tick } from "./lib";

export type Setting = { name: string; value: string };

/** Lochschiene für eine Einstellung am Gerät. Positionen sind Zahlen, Buchstaben oder kurze Wörter. */
export function SettingRail({ name, positions, value, onChange, onEdit }: {
  name: string; positions: string[]; value: string; onChange: (v: string) => void;
  /** Öffnet das Umbenennen oder Entfernen dieser Einstellung. */
  onEdit?: () => void;
}) {
  const rail = React.useRef<HTMLDivElement>(null);
  const [drag, setDrag] = React.useState(false);
  const i = positions.indexOf(value);
  const set = (n: number) => {
    const k = Math.round(clamp(n, 0, positions.length - 1));
    if (positions[k] !== value) { tick(); onChange(positions[k]); }
  };
  const fromX = (x: number) => {
    const r = rail.current!.getBoundingClientRect();
    set(((x - r.left) / r.width) * positions.length - 0.5);
  };
  return (
    <div className="gt-rail">
      <div className="gt-rail__head">
        {onEdit ? <button type="button" className="gt-rail__name label" aria-label={`${name} bearbeiten`} onClick={onEdit}>{name}<Icon name="bearbeiten" size={18} /></button> : <span className="label">{name}</span>}
        <output className={cx("gt-num", value.length > 3 ? "title" : "num-lg")} key={value}>{value || "–"}</output>
      </div>
      <div
        ref={rail} className={cx("gt-rail__bar", drag && "is-drag")} role="slider" tabIndex={0} aria-label={name}
        aria-valuemin={1} aria-valuemax={positions.length} aria-valuenow={i + 1} aria-valuetext={value || "nicht gesetzt"}
        style={{ "--n": positions.length, "--i": Math.max(i, 0) } as React.CSSProperties}
        onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setDrag(true); fromX(e.clientX); }}
        onPointerMove={(e) => drag && fromX(e.clientX)} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}
        onKeyDown={(e) => {
          const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key];
          if (d) { e.preventDefault(); set(i + d); }
          else if (e.key === "Home" || e.key === "End") { e.preventDefault(); set(e.key === "Home" ? 0 : positions.length - 1); }
        }}
      >
        {positions.map((p) => <span key={p} className="gt-hole" aria-hidden />)}
        {i >= 0 ? <span className="gt-rail__pin" aria-hidden /> : null}
      </div>
      <div className="gt-rail__scale micro" aria-hidden style={{ "--n": positions.length } as React.CSSProperties}>
        {positions.map((p) => <span key={p} data-on={p === value || undefined}>{p}</span>)}
      </div>
    </div>
  );
}

/** Einstellungen zum Ablesen am Gerät: gross, auf Armlänge. */
export function SettingsPlate({ settings, onEdit }: { settings: Setting[]; onEdit?: () => void }) {
  if (!settings.length) {
    return (
      <div className="gt-empty gt-empty--inline">
        <p className="text">Für dieses Gerät ist noch nichts eingestellt.</p>
        {onEdit ? <button type="button" className="gt-link label" onClick={onEdit}>Einstellungen anlegen</button> : null}
      </div>
    );
  }
  return (
    <dl className="gt-settings" data-odd={(settings.length > 3 && settings.length % 2 === 1) || undefined}
      style={{ "--cols": settings.length === 3 ? 3 : settings.length === 1 ? 1 : 2 } as React.CSSProperties}>
      {settings.map((s) => (
        <div key={s.name}>
          <dt className="caption">{s.name}</dt>
          <dd className={cx("gt-num", s.value.length > 3 ? "title" : "num-lg")}>{s.value || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Foto des Geräts oder Platz dafür. */
export function PhotoSlot({ src, alt = "", size = 64, onPick, label }: {
  src?: string | null; alt?: string; size?: number; onPick?: () => void;
  /** Gesprochener Name des Knopfs, wenn Tippen etwas anderes tut als ersetzen oder aufnehmen. */
  label?: string;
}) {
  // eslint-disable-next-line @next/next/no-img-element -- Data-URL aus der Datenbank
  const inner = src ? <img src={src} alt={alt} /> : <Icon name="kamera" size={size > 70 ? 28 : 22} />;
  const style = { width: size, height: size };
  return onPick
    ? <button type="button" className={cx("gt-photo", !src && "gt-photo--empty")} style={style} onClick={onPick} aria-label={label ?? (src ? "Foto ersetzen" : "Foto aufnehmen")}>{inner}</button>
    : <span className={cx("gt-photo", !src && "gt-photo--empty")} style={style}>{inner}</span>;
}

/**
 * Schemazeichnung einer Rudermaschine. Sitzhöhe, Rückenlehne und Gewicht bewegen die Zeichnung mit.
 * Alles Verstellbare trägt die Pin-Farbe, wie an echten Geräten.
 */
export function MachineFigure({ seat, back, load, seatMax = 8, backMax = 8, className }: {
  seat: number; back: number;
  /** 0 bis 1: Anteil des Stapels über dem Pin. */
  load: number;
  seatMax?: number; backMax?: number; className?: string;
}) {
  const s = (seat - 1) / (seatMax - 1);
  const b = (back - 1) / (backMax - 1);
  const seatY = -s * 64;
  const backX = b * 62;
  const plates = 11;
  const on = Math.max(1, Math.round(clamp(load) * plates));
  return (
    <svg className={cx("gt-machine", className)} viewBox="0 0 560 420" role="img"
      aria-label={`Gerät mit Sitz auf ${seat} und Lehne auf ${back}`}>
      <g className="gt-machine__frame"><path d="M40 396H528" /><path d="M86 396V34H262V84" /><path d="M176 396V34" /><path d="M360 396V304" /></g>
      <path className="gt-machine__cable" d="M131 148V52H238L268 146" />
      <g className="gt-machine__stack">
        {Array.from({ length: plates }, (_, i) => (
          <rect key={i} x="98" width="66" height="15" rx="3" y={170 + i * 20} data-on={i < on || undefined}
            style={{ transform: `translateY(${i < on ? -20 : 0}px)` }} />
        ))}
        <g style={{ transform: `translateY(${(on - 1) * 20}px)` }} className="gt-machine__move">
          <path className="gt-machine__adj-line" d="M164 157.5H196" /><circle className="gt-machine__adj" cx="206" cy="157.5" r="11" />
        </g>
      </g>
      <g className="gt-machine__arm"><path d="M262 84L276 214" /><path d="M270 216L314 206" /></g>
      <g className="gt-machine__holes">{Array.from({ length: seatMax }, (_, i) => <circle key={i} cx="360" cy={384 - i * 9.2} r="2.6" />)}</g>
      <g className="gt-machine__move" style={{ transform: `translateY(${seatY}px)` }}>
        <path className="gt-machine__post" d="M360 366V326" />
        <path className="gt-machine__post" d="M420 316H530" />
        <rect className="gt-machine__pad" x="304" y="304" width="132" height="24" rx="10" />
        <path className="gt-machine__adj-line" d="M360 354H388" /><circle className="gt-machine__adj" cx="398" cy="354" r="11" />
        <g className="gt-machine__move" style={{ transform: `translateX(${-backX}px)` }}>
          <path className="gt-machine__post" d="M516 316V250H500" />
          <rect className="gt-machine__pad" x="478" y="178" width="24" height="120" rx="10" />
          <circle className="gt-machine__adj" cx="516" cy="316" r="11" />
        </g>
      </g>
    </svg>
  );
}
