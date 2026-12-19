"use client";

import * as React from "react";
import { ICONS } from "./icon-data";
import { cx, tick, useLatest } from "./lib";

export type IconName = keyof typeof ICONS | string;

export function Icon({ name, size = 24, strokeWidth = 2, className, title }: {
  name: IconName; size?: number; strokeWidth?: number; className?: string; title?: string;
}) {
  const nodes = ICONS[name] ?? [];
  return (
    <svg
      className={cx("gt-icon", className)} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}
    >
      {nodes.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}

/** Link-Komponente für alles mit `href`. Ohne Provider ein normales <a>, in Next.js: <LinkContext.Provider value={Link}>. */
export const LinkContext = React.createContext<React.ElementType>("a");

/** Link über den LinkContext. */
export function Anchor(props: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return React.createElement(React.useContext(LinkContext), props);
}

/** Mit `href` ein Link, sonst eine Taste. */
export function Press({ href, onClick, ...rest }: {
  href?: string; onClick?: () => void; className?: string; children: React.ReactNode;
  "aria-label"?: string; "aria-current"?: "page" | "true";
}) {
  return href ? <Anchor href={href} {...rest} /> : <button type="button" onClick={onClick} {...rest} />;
}

type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  children: React.ReactNode;
  /** primary: ein Griff pro Screen. */
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg";
  icon?: IconName;
  block?: boolean;
  /** Beschäftigt: Text bleibt stehen, Tippen ist gesperrt. */
  busy?: boolean;
  href?: string;
};

export function Button({ children, variant = "primary", size = "md", icon, block, busy, disabled, href, className, ...rest }: ButtonProps) {
  const cls = cx("gt-btn label", `gt-btn--${variant}`, size === "lg" && "gt-btn--lg", block && "gt-btn--block", className);
  const inner = (
    <>
      {busy ? <span className="gt-btn__spin" aria-hidden /> : icon ? <Icon name={icon} size={20} strokeWidth={2.4} /> : null}
      <span>{children}</span>
    </>
  );
  if (href) return <Anchor className={cls} href={href}>{inner}</Anchor>;
  // Busy is aria-disabled, not disabled: a disabled button drops its focus to <body>.
  // Cancelling the click also stops a form submit, by tap or by Enter in a field.
  const locked = busy && !disabled;
  return (
    <button
      type="button" {...rest} className={cls} disabled={disabled} aria-busy={busy || undefined} aria-disabled={locked || undefined}
      onClick={locked ? (e) => e.preventDefault() : rest.onClick}
    >
      {inner}
    </button>
  );
}

export function IconButton({ icon, label, tone = "quiet", className, href, ...rest }: {
  icon: IconName; label: string; tone?: "quiet" | "fill" | "accent"; href?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const shared = { className: cx("gt-iconbtn", `gt-iconbtn--${tone}`, className), "aria-label": label, title: label };
  if (href) return <Anchor {...shared} href={href}><Icon name={icon} size={22} /></Anchor>;
  return (
    <button type="button" {...rest} {...shared}>
      <Icon name={icon} size={22} />
    </button>
  );
}

export function TextField({ label, hint, error, icon, multiline, className, id, ...rest }: {
  label: string; hint?: string; error?: string; icon?: IconName; multiline?: boolean; className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">) {
  const auto = React.useId();
  const fid = id ?? auto;
  const note = error ?? hint;
  const shared = { id: fid, "aria-invalid": error ? true : undefined, "aria-describedby": note ? fid + "-n" : undefined } as const;
  return (
    <div className={cx("gt-field", error && "gt-field--error", className)}>
      <label className="label" htmlFor={fid}>{label}</label>
      <div className="gt-field__box">
        {icon ? <Icon name={icon} size={20} /> : null}
        {multiline
          ? <textarea className="text" rows={3} {...shared} {...(rest as unknown as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
          : <input className="text" {...shared} {...rest} />}
      </div>
      {note ? (
        <p id={fid + "-n"} className="caption gt-field__note">
          {error ? <Icon name="achtung" size={16} /> : null}{note}
        </p>
      ) : null}
    </div>
  );
}

/** Zahl mit Minus und Plus. Tippen und Halten zählt schneller. */
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 999, unit }: {
  label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; unit?: string;
}) {
  const val = useLatest(value);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const bump = (d: number) => {
    const next = Math.min(max, Math.max(min, Math.round((val.current + d) * 100) / 100));
    if (next !== val.current) { tick(); onChange(next); }
  };
  const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const hold = (d: number) => {
    const run = (wait: number) => { timer.current = setTimeout(() => { bump(d); run(90); }, wait); };
    stop(); run(420);
  };
  React.useEffect(() => stop, []);
  const btn = (d: number, icon: IconName, word: string, off: boolean) => (
    <button type="button" className="gt-stepper__btn" aria-label={`${label}: ${word}`} disabled={off}
      onClick={() => bump(d)} onPointerDown={() => hold(d)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      <Icon name={icon} size={22} strokeWidth={2.4} />
    </button>
  );
  return (
    <div className="gt-stepper" role="group" aria-label={label}>
      <span className="label gt-stepper__label">{label}</span>
      <div className="gt-stepper__row">
        {btn(-step, "minus", "weniger", value <= min)}
        <output className="num-lg gt-num" aria-live="polite">{value}{unit ? <small className="label">{unit}</small> : null}</output>
        {btn(step, "plus", "mehr", value >= max)}
      </div>
    </div>
  );
}

/** Umschalter für Varianten. Das Feld gleitet, der Text bleibt stehen. */
export function SegmentedControl({ options, value, onChange, label }: {
  options: string[]; value: string; onChange: (v: string) => void; label: string;
}) {
  const i = Math.max(0, options.indexOf(value));
  return (
    <div className="gt-seg" role="radiogroup" aria-label={label} style={{ "--n": options.length, "--i": i } as React.CSSProperties}>
      <span className="gt-seg__thumb" aria-hidden />
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={o === value} className="label" onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

/** Auswahl aus wenigen Wörtern, zum Beispiel die Kategorie einer Übung. */
export function ChoiceChips({ options, value, onChange, label }: {
  options: string[]; value: string; onChange: (v: string) => void; label: string;
}) {
  return (
    <div className="gt-chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={o === value} className="gt-chip label" onClick={() => onChange(o)}>
          <span className="gt-hole" data-on={o === value || undefined} aria-hidden />{o}
        </button>
      ))}
    </div>
  );
}
