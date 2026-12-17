"use client";

import * as React from "react";
import { AVATAR_ART } from "./avatar-data";
import { Icon } from "./controls";
import type { IconNode } from "./icon-data";
import { cx } from "./lib";

const ART: Record<string, IconNode[] | undefined> = AVATAR_ART;

/** Sportliches Piktogramm auf einer Scheibe in stage, Tag und Nacht gleich. Ohne Motiv: leeres Loch mit Profil-Zeichen. */
export function Avatar({ motif, size = 64, title, className }: {
  /** Schlüssel aus lib/domain/avatars.ts; unbekannt oder null zeigt das leere Loch. */
  motif: string | null; size?: number;
  /** Ohne title ist der Avatar Schmuck (aria-hidden). */
  title?: string; className?: string;
}) {
  // Own keys only: the database format allows words like «constructor».
  const nodes = motif && Object.hasOwn(ART, motif) ? ART[motif] : undefined;
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true as const };
  if (!nodes) {
    return (
      <span className={cx("gt-avatar gt-avatar--empty", className)} style={{ width: size, height: size }} {...a11y}>
        <Icon name="profil" size={Math.round(size * 0.46)} />
      </span>
    );
  }
  return (
    <svg className={cx("gt-avatar", className)} width={size} height={size} viewBox="0 0 48 48" {...a11y}>
      <circle className="gt-avatar__plate" cx="24" cy="24" r="24" />
      <g fill="currentColor">{nodes.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))}</g>
    </svg>
  );
}

export type AvatarOption = { key: string | null; label: string; spoken: string };

/**
 * Auswahl als Radiogruppe. Pfeiltasten, Pos1 und Ende bewegen nur den Fokus; Leertaste, Enter oder Tippen wählen.
 * So sichert und schliesst ein Sheet nicht schon beim ersten Pfeil.
 */
export function AvatarPicker({ label, options, value, onChange, busy, busyKey }: {
  label: string; options: AvatarOption[]; value: string | null; onChange: (key: string | null) => void;
  /** Während des Sicherns: Tippen gesperrt, busyKey zeigt den Kreisel. */
  busy?: boolean; busyKey?: string | null;
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const [focus, setFocus] = React.useState(() => Math.max(0, options.findIndex((o) => o.key === value)));
  const move = (e: React.KeyboardEvent, i: number) => {
    const n = options.length;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + n) % n;
    setFocus(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="gt-avatars" role="radiogroup" aria-label={label} aria-busy={busy || undefined}>
      {options.map((o, i) => {
        const on = o.key === value;
        const spinning = busy && busyKey === o.key;
        return (
          <button
            key={o.key ?? "-"} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on}
            aria-label={o.spoken} tabIndex={i === Math.min(focus, options.length - 1) ? 0 : -1} className="gt-avatars__opt"
            onFocus={() => setFocus(i)} onKeyDown={(e) => move(e, i)} onClick={() => (busy ? undefined : onChange(o.key))}
          >
            <span className="gt-avatars__disc">
              <Avatar motif={o.key} size={56} />
              {on || spinning ? <span className="gt-hole gt-avatars__mark" data-on={on || undefined}>{spinning ? <span className="gt-btn__spin" /> : null}</span> : null}
            </span>
            <span className="micro">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
