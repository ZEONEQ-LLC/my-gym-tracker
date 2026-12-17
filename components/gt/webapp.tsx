"use client";

import * as React from "react";
import { Button, Icon, IconButton } from "./controls";
import { cx } from "./lib";
import { SheetInline } from "./shell";

/** App-Icon aus dem bestehenden Hantel-Zeichen. */
export function AppIcon({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <svg className={cx("gt-appicon", className)} width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="Gym Tracker">
      <rect width="512" height="512" rx="112" className="gt-appicon__bg" />
      <g transform="translate(256 256) scale(17.5) translate(-12 -12)" fill="none" strokeLinecap="round">
        <path d="M3 9v6M21 9v6" className="gt-appicon__pin" strokeWidth="3" />
        <path d="M6 12h12" className="gt-appicon__bar" strokeWidth="3" />
        <path d="M6 7v10M18 7v10" className="gt-appicon__bar" strokeWidth="3.6" />
      </g>
    </svg>
  );
}

/** Name in der Plakatschrift. Es gibt kein gezeichnetes Logo. */
export function Wordmark({ size = 22, icon = true }: { size?: number; icon?: boolean }) {
  return (
    <span className="gt-wordmark" style={{ fontSize: size }}>
      {icon ? <AppIcon size={Math.round(size * 1.6)} /> : null}<span>Gym Tracker</span>
    </span>
  );
}

/** Hinweis nach der ersten Anmeldung: so kommt die App auf den Homescreen. */
export function InstallPrompt({ platform, onInstall, onClose }: {
  platform: "ios" | "android";
  /** Android: löst das gemerkte beforeinstallprompt-Ereignis aus. */
  onInstall?: () => void;
  onClose?: () => void;
}) {
  return (
    <section className="gt-install" aria-label="Auf den Homescreen legen">
      <div className="gt-install__head">
        <AppIcon size={56} />
        <div><p className="title">Leg Gym Tracker auf den Homescreen</p><p className="caption">Startet im Vollbild, ohne Adresszeile.</p></div>
        <IconButton icon="x" label="Später" onClick={onClose} />
      </div>
      {platform === "ios" ? (<>
        <ol className="gt-install__steps">
          <li className="text"><span className="gt-install__key"><Icon name="teilen" size={22} /></span><span>In Safari auf <b>Teilen</b> tippen</span></li>
          <li className="text"><span className="gt-install__key"><Icon name="homescreen" size={22} /></span><span><b>Zum Home-Bildschirm</b> wählen</span></li>
          <li className="text"><span className="gt-install__key"><Icon name="check" size={22} /></span><span>Mit <b>Hinzufügen</b> bestätigen</span></li>
        </ol>
        <p className="caption gt-install__note">Beim ersten Start meldest du dich einmal neu an. Danach bleibst du drin.</p>
      </>) : <Button block icon="installieren" onClick={onInstall}>App installieren</Button>}
    </section>
  );
}

/** Telefonrahmen für Landingpage und Doku. Der Inhalt läuft in 390px Breite und wird skaliert. */
export function PhoneFrame({ width = 300, height, children, className, label }: {
  width?: number;
  /** Innere Höhe bei 390px Breite. */
  height?: number; children: React.ReactNode; className?: string; label?: string;
}) {
  const s = width / 390;
  const h = height ?? 800;
  return (
    <div className={cx("gt-phone", className)} style={{ width: width + 16, height: h * s + 16 }} role={label ? "img" : undefined} aria-label={label}>
      <div className="gt-phone__clip" style={{ width, height: h * s }}>
        <div className="gt-phone__screen" style={{ width: 390, height: h, transform: `scale(${s})` }}><SheetInline.Provider value>{children}</SheetInline.Provider></div>
      </div>
    </div>
  );
}
