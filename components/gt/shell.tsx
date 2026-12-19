"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Button, Icon, IconButton, Press, type IconName } from "./controls";
import { cx, scrollParent, useLatest } from "./lib";

export type Tab = { id: string; label: string; icon: IconName;
  /** Mit href wird der Tab ein Link, zum Beispiel "/verlauf". */
  href?: string };
export const TABS: Tab[] = [
  { id: "uebungen", label: "Übungen", icon: "hantel" },
  { id: "verlauf", label: "Verlauf", icon: "verlauf" },
  { id: "profil", label: "Profil", icon: "profil" },
];

/** Hauptnavigation. Auf dem Handy schwebend unten, ab 720px Seitenleiste. */
export function TabBar({ tabs = TABS, value, onChange, rail }: {
  tabs?: Tab[]; value: string; onChange?: (id: string) => void;
  /** Seitenleiste erzwingen; sonst entscheidet die Breite des Containers. */
  rail?: boolean;
}) {
  const i = Math.max(0, tabs.findIndex((t) => t.id === value));
  return (
    <nav className={cx("gt-tabs", rail && "gt-tabs--rail")} aria-label="Hauptnavigation" style={{ "--n": tabs.length, "--i": i } as React.CSSProperties}>
      <span className="gt-tabs__pin" aria-hidden />
      {tabs.map((t) => (
        <Press key={t.id} className="gt-tab" href={t.href} aria-current={t.id === value ? "page" : undefined} onClick={() => onChange?.(t.id)}>
          <Icon name={t.icon} size={24} /><span className="micro">{t.label}</span>
        </Press>
      ))}
    </nav>
  );
}

/** Kopffläche in Aqua. Trägt den Titel eines Screens und das, was zuerst gelesen werden soll. */
export function ScreenTop({ title, eyebrow, avatar, action, children, joined }: {
  title?: string; eyebrow?: string;
  /** Avatar vor der Zeile über dem Titel, zum Beispiel neben «Hoi Kim». Nur Schmuck: aria-hidden. */
  avatar?: React.ReactNode;
  action?: React.ReactNode; children?: React.ReactNode;
  /** Schliesst an einen ScreenHeader darüber an. */
  joined?: boolean;
}) {
  return (
    <div className={cx("gt-top", joined && "gt-top--joined")} data-theme="light">
      {title ? <div className="gt-top__row"><div>{eyebrow ? <p className={cx("label", avatar ? "gt-top__hoi" : undefined)}>{avatar}{avatar ? <span>{eyebrow}</span> : eyebrow}</p> : null}<h1 className="screen-title">{title}</h1></div>{action}</div> : null}
      {children}
    </div>
  );
}

/** Kopfzeile eines geöffneten Screens: zurück, Titel, eine Aktion. */
export function ScreenHeader({ title, subtitle, onBack, backLabel = "Zurück", action, reveal }: {
  title?: string; subtitle?: string; onBack?: () => void; backLabel?: string; action?: React.ReactNode;
  /** Titel erst zeigen, wenn der grosse Titel darunter weggescrollt ist. */
  reveal?: boolean;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = React.useState(false);
  const past = !reveal || scrolled;
  React.useEffect(() => {
    if (!reveal) return;
    // What scrolls depends on the width (the detail column from 1080px, else the
    // window), so look it up again when the width crosses that line.
    let sp: HTMLElement | Window = window;
    const on = () => setScrolled((sp instanceof HTMLElement ? sp.scrollTop : window.scrollY) > 72);
    const attach = () => {
      sp.removeEventListener("scroll", on);
      const own = ref.current?.parentElement;
      sp = own && /auto|scroll/.test(getComputedStyle(own).overflowY) ? own : scrollParent(ref.current);
      sp.addEventListener("scroll", on, { passive: true });
      on();
    };
    const first = requestAnimationFrame(attach);
    window.addEventListener("resize", attach);
    return () => { cancelAnimationFrame(first); window.removeEventListener("resize", attach); sp.removeEventListener("scroll", on); };
  }, [reveal]);
  return (
    // Kein <header>: in der Detailspalte wäre es ein Banner innerhalb einer Landmarke.
    <div ref={ref} className="gt-head" data-theme="light">
      <IconButton icon="zurueck" label={backLabel} tone="fill" onClick={onBack} />
      {/* Ohne reveal ist der Titel hier die Überschrift des Screens, mit reveal steht das h1 darunter. */}
      <div className="gt-head__title" data-past={past || undefined} aria-hidden={!past || undefined}>{title ? (reveal ? <span className="label">{title}</span> : <h1 className="label">{title}</h1>) : null}{subtitle ? <span className="micro">{subtitle}</span> : null}</div>
      <div className="gt-head__action">{action}</div>
    </div>
  );
}

/** Klebende Hauptaktion am unteren Rand, über der Safe Area. */
export function ActionBar({ children }: { children: React.ReactNode }) {
  return <div className="gt-action">{children}</div>;
}

/** true: Sheets bleiben an Ort, zum Beispiel im Telefonrahmen der Landingpage. Sonst liegen sie am body. */
export const SheetInline = React.createContext(false);

type CloseWatcherLike = { onclose: (() => void) | null; destroy(): void };

/** Sheet von unten; ab 720px ein Dialog in der Mitte. Escape, Tippen auf den Grund und Android-Zurück schliessen. */
export function Sheet({ open, title, aside, onClose, children, actions, initialFocus = "panel" }: {
  open: boolean; title: string;
  /** "field": der Fokus geht beim Öffnen ins erste Eingabefeld (Sheets zum Benennen), sonst auf das Panel. */
  initialFocus?: "panel" | "field";
  /** Wert neben dem Titel, zum Beispiel das gewählte Gewicht. */
  aside?: React.ReactNode;
  onClose: () => void; children: React.ReactNode; actions?: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const inline = React.useContext(SheetInline);
  const close = useLatest(onClose);
  const focusTarget = useLatest(initialFocus);
  React.useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const field = focusTarget.current === "field" ? ref.current?.querySelector<HTMLElement>("input:not([type=hidden]),textarea") : null;
    (field ?? ref.current)?.focus({ preventScroll: true });
    // Where the browser has it (Chrome), CloseWatcher answers Android's back button and Escape, without a history
    // entry that would compete with the router. It fires once, so a Sheet that stays open (busy) gets a new one.
    let watcher: CloseWatcherLike | null = null;
    const watch = () => {
      const Watcher = (window as { CloseWatcher?: new () => CloseWatcherLike }).CloseWatcher;
      if (!Watcher || inline) return; // the landing page's phone must not catch the page's back button
      watcher = new Watcher();
      watcher.onclose = () => { watch(); close.current(); };
    };
    watch();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !watcher) close.current();
      if (e.key !== "Tab" || !ref.current) return;
      const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]),input,textarea,a[href],[tabindex="0"]'));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { watcher?.destroy(); document.removeEventListener("keydown", key); before?.focus?.({ preventScroll: true }); };
  }, [close, focusTarget, inline, open]);
  if (!open) return null;
  const sheet = (
    <div className="gt-sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="gt-sheet__panel" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
        <div className="gt-sheet__head"><h2 id={id} className="title">{title}</h2>{aside ? <div className="gt-sheet__aside">{aside}</div> : null}<IconButton icon="x" label="Schliessen" onClick={onClose} /></div>
        <div className="gt-sheet__body">{children}</div>
        {actions ? <div className="gt-sheet__actions">{actions}</div> : null}
      </div>
    </div>
  );
  return inline || typeof document === "undefined" ? sheet : createPortal(sheet, document.body);
}

/** Meldung im Fluss des Screens. */
export function Notice({ kind = "info", title, children, action, onAction }: {
  kind?: "info" | "success" | "error"; title: string; children?: React.ReactNode; action?: string; onAction?: () => void;
}) {
  return (
    <div className={cx("gt-notice", `gt-notice--${kind}`)} role={kind === "error" ? "alert" : "status"}>
      <Icon name={{ info: "info", success: "check", error: "achtung" }[kind]} size={22} />
      <div><p className="label">{title}</p>{children ? <p className="caption">{children}</p> : null}
        {action ? <button type="button" className="gt-link label" onClick={onAction}>{action}</button> : null}</div>
    </div>
  );
}

/** Leerer Zustand: sagt, was als Nächstes zu tun ist. */
export function EmptyState({ title, children, action, onAction, href, icon = "plus" }: {
  title: string; children: React.ReactNode; action?: string; onAction?: () => void;
  /** Ziel des Knopfs als Link, statt onAction. */
  href?: string; icon?: IconName;
}) {
  return (
    <div className="gt-empty">
      <span className="gt-empty__holes" aria-hidden><i /><i /><i /><i /><i /></span>
      <p className="title">{title}</p><p className="text">{children}</p>
      {action ? <Button icon={icon} href={href} onClick={onAction}>{action}</Button> : null}
    </div>
  );
}

/**
 * Rahmen der App: Navigation, Liste, ab 1080px daneben das Detail. Mit detailOpen ist das Detail der geöffnete Screen:
 * unter 1080px deckt es Liste und Navigation zu, ab 1080px steht es neben der Liste. Ohne detailOpen zeigt die Spalte
 * ab 1080px eine Vorschau. Allein CSS entscheidet über die Breite, darum gibt es kein Springen beim Laden.
 */
export function AppShell({ tab, onTab, tabs, children, detail, detailOpen, detailKey }: {
  tab: string; onTab?: (id: string) => void; tabs?: Tab[]; children: React.ReactNode; detail?: React.ReactNode;
  detailOpen?: boolean;
  /** Wechselt der Schlüssel, beginnt die Spalte wieder oben (zum Beispiel der Pfad). */
  detailKey?: string;
}) {
  const col = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => { col.current?.scrollTo(0, 0); }, [detailKey]);
  return (
    <div className="gt-app"><div className="gt-app__grid" data-detail={detail ? true : undefined} data-open={detailOpen || undefined}>
      <TabBar tabs={tabs} value={tab} onChange={onTab} />
      <div className="gt-app__main" role={detailOpen ? "region" : "main"} aria-label={detailOpen ? "Liste" : undefined}>{children}</div>
      {detail ? <div ref={col} className="gt-app__detail" role={detailOpen ? "main" : "complementary"} aria-label={detailOpen ? undefined : "Vorschau"}>{detail}</div> : null}
    </div></div>
  );
}
