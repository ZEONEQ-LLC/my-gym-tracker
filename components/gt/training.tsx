"use client";

import * as React from "react";
import { Icon, Press } from "./controls";
import { cx, fmtKg, loadAxes } from "./lib";
import { PhotoSlot, type Setting } from "./settings";
import { LoadNumber } from "./stack";

export type SetEntry = { reps: number; weight: number };

/**
 * Übung als Platte im Stapel. Links öffnen, rechts direkt eintragen.
 * Offen ist ein Loch, erledigt steckt der Pin und die Platte ist gehoben (Aqua).
 */
export function ExerciseCard({ name, when, kg, max, photo, settings, state = "open", progress, href, logHref, onOpen, onLog, selected, current }: {
  name: string;
  /** Wann zuletzt: «vor 5 Tagen», «Heute erledigt», «Noch nicht trainiert». */
  when: string;
  /** Höchstes Gewicht des letzten Trainings. Fehlt, wenn es noch keines gibt. */
  kg?: number;
  /** Bestleistung in dieser Übung, steuert die Schriftstärke. Nie das Höchstgewicht der Liste. */
  max?: number;
  photo?: string | null;
  /** Kurzform der Geräte-Einstellungen, die ersten drei stehen auf der Platte. */
  settings?: Setting[];
  state?: "open" | "partial" | "done";
  /** Bei Varianten: «1/2». */
  progress?: string;
  /** Ziel beim Öffnen, sonst `onOpen`. */
  href?: string;
  /** Ziel beim Eintragen, sonst `onLog`. */
  logHref?: string;
  onOpen?: () => void;
  onLog?: () => void;
  /** Schwarzer Ring: diese Übung steht ab 1080px rechts daneben. */
  selected?: boolean;
  /** Die Adresse zeigt diese Übung (aria-current). */
  current?: boolean;
}) {
  return (
    <article className={cx("gt-ex", `gt-ex--${state}`, selected && "is-selected")} data-theme={state === "done" ? "light" : undefined}>
      <Press className="gt-ex__open" href={href} onClick={onOpen} aria-current={current ? "true" : undefined}>
        {photo ? <PhotoSlot src={photo} size={56} /> : null}
        <span className="gt-ex__text">
          <span className="gt-ex__name">{name}</span>
          <span className="gt-ex__when caption">{when}</span>
          {kg ? <LoadNumber kg={kg} max={max ?? kg} size="lg" /> : null}
          {settings?.length ? (
            <span className="gt-ex__set caption">
              {settings.slice(0, 3).map((s) => <span key={s.name}>{s.name} <b className="gt-num">{s.value}</b></span>)}
            </span>
          ) : null}
        </span>
      </Press>
      <Press className="gt-ex__log" href={logHref} onClick={onLog}
        aria-label={state === "done" ? `${name}: erledigt, weiteren Satz eintragen` : state === "partial" ? `${name}: ${progress} erledigt, Training eintragen` : `${name}: Training eintragen`}>
        <span className="gt-ex__hole" aria-hidden>
          {state === "done" ? <Icon name="check" size={24} />
            : state === "partial" ? <b className="micro gt-num">{progress}</b>
            : <Icon name="plus" size={22} />}
        </span>
      </Press>
    </article>
  );
}

const num = (s: string) => { const v = parseFloat(s.replace(",", ".")); return Number.isFinite(v) ? v : 0; };

/** Eine Satz-Zeile beim Eintragen. Aktiv zeigt sie Schnellwerte für das Gewicht. */
export function SetRow({ index, reps, weight, max, active, step = 2.5, onChange, onFocus, onRemove, onPickWeight }: {
  index: number; reps: string; weight: string;
  /** Bestleistung der Übung, steuert die Schriftstärke der kg-Zahl. */
  max: number;
  active?: boolean;
  /** Kleinster Sprung am Gerät. */
  step?: number;
  onChange: (next: { reps: string; weight: string }) => void;
  onFocus?: () => void;
  /** Fehlt, wenn nur ein Satz da ist. */
  onRemove?: () => void;
  /** Öffnet den Gewichtsstapel. */
  onPickWeight?: () => void;
}) {
  const kg = num(weight);
  const add = (d: number) => onChange({ reps, weight: fmtKg(Math.max(0, kg + d)) });
  return (
    <div className={cx("gt-set", active && "is-active")} onFocus={onFocus}>
      <div className="gt-set__main">
        <span className="gt-set__no label gt-num">{index}</span>
        <label className="gt-set__cell">
          <input className="num-md gt-num" inputMode="numeric" value={reps} placeholder="0"
            aria-label={`Satz ${index}: Wiederholungen`} onChange={(e) => onChange({ reps: e.target.value, weight })} />
          <span className="micro">Wdh</span>
        </label>
        <span className="gt-set__x label" aria-hidden>×</span>
        <label className="gt-set__cell gt-set__cell--kg">
          <input className="num-md gt-num" inputMode="decimal" value={weight} placeholder="0" style={loadAxes(max ? kg / max : 0, 0.8)}
            aria-label={`Satz ${index}: Gewicht in kg`} onChange={(e) => onChange({ reps, weight: e.target.value })} />
          <span className="micro">kg</span>
        </label>
        {active && onRemove ? (
          <button type="button" className="gt-iconbtn gt-iconbtn--quiet" aria-label={`Satz ${index} entfernen`} onClick={onRemove}>
            <Icon name="loeschen" size={20} />
          </button>
        ) : null}
      </div>
      {active ? (
        <div className="gt-set__quick">
          <button type="button" className="gt-quick label" onClick={() => add(-step)}>−{fmtKg(step)} kg</button>
          <button type="button" className="gt-quick label" onClick={() => add(step)}>+{fmtKg(step)} kg</button>
          {onPickWeight ? <button type="button" className="gt-quick label" onClick={onPickWeight}><Icon name="pin" size={20} />Stapel</button> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Das letzte Training auf einen Blick: Sätze links, höchstes Gewicht gross. Schliesst an SettingsPlate an. */
export function LastSession({ when, sets, max }: { when: string; sets: SetEntry[]; max: number }) {
  return (
    <div className="gt-last">
      <div><p className="caption">Letztes Mal, {when}</p>
        <p className="gt-last__sets num-sm gt-num">{sets.map((s, i) => <span key={i}>{s.reps} <i className="gt-x">×</i> {fmtKg(s.weight)}</span>)}</p></div>
      <LoadNumber kg={Math.max(...sets.map((s) => s.weight))} max={max} size="xl" />
    </div>
  );
}

/** Ein vergangenes Training: Datum, Sätze, Notiz. */
export function SessionEntry({ day, month, title, sets, max, note, href, onOpen }: {
  day: string; month: string; title: string; sets: SetEntry[]; max: number; note?: string; href?: string; onOpen?: () => void;
}) {
  return (
    <Press className="gt-session" href={href} onClick={onOpen}>
      <span className="gt-session__date"><b className="num-md gt-num">{day}</b><span className="micro">{month}</span></span>
      <span className="gt-session__body">
        <span className="label">{title}</span>
        <span className="gt-session__sets">
          {sets.map((s, i) => <span key={i} className="num-sm gt-num">{s.reps} <i className="gt-x">×</i> <LoadNumber kg={s.weight} max={max} size="sm" unit={false} />{i === sets.length - 1 ? <span className="micro"> kg</span> : null}</span>)}
        </span>
        {note ? <span className="caption">{note}</span> : null}
      </span>
      <Icon name="weiter" size={20} />
    </Press>
  );
}
