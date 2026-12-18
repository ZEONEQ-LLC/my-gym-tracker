"use client";

// Hint to put the app on the home screen (design v2, Paket 8; design/WebApp.md).
// Only on a phone in the browser: never in the installed app, never on a
// computer. iPhone: the three steps. Android: a button that fires the
// remembered `beforeinstallprompt`; without that event nothing shows.
// Closing it is remembered in this browser.

import { useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/gt/controls";
import { InstallPrompt } from "@/components/gt/webapp";
import { isStandalone } from "@/components/layout/use-standalone";

type Platform = "ios" | "android";
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const CLOSED_KEY = "gt-install-hint-closed";

let deferred: InstallEvent | null = null;
let closed: boolean | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// At module load. InstallListener in the root layout loads this module on every
// page, so the event isn't missed when Chrome fires it before the list (e.g.
// right after signing up on /registrieren).
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep Chrome's own bar away; our button asks instead
    deferred = e as InstallEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
  });
}

function isClosed(): boolean {
  if (closed === null) {
    try {
      closed = window.localStorage.getItem(CLOSED_KEY) === "1";
    } catch {
      closed = false; // storage blocked: show it, closing then lasts for this page
    }
  }
  return closed;
}

function phonePlatform(): Platform | null {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch points tell it apart.
  if (/iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return null;
}

/** Which hint this browser can show (closed or not), or null. */
function available(): Platform | null {
  if (isStandalone()) return null;
  const platform = phonePlatform();
  if (platform === "android" && !deferred) return null;
  return platform;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

const getServer = () => null;

/** The hint for the list: null once closed. */
function useListHint(): Platform | null {
  return useSyncExternalStore(subscribe, () => (isClosed() ? null : available()), getServer);
}

/** Whether a hint exists here at all (for the Profil row). */
function useAvailable(): Platform | null {
  return useSyncExternalStore(subscribe, available, getServer);
}

function close() {
  closed = true;
  try {
    window.localStorage.setItem(CLOSED_KEY, "1");
  } catch {
    // storage blocked: closed for this page only
  }
  emit();
}

async function install() {
  const event = deferred;
  if (!event) return;
  // The event works once; a new one comes when Chrome offers it again.
  deferred = null;
  emit();
  try {
    await event.prompt();
    await event.userChoice;
  } catch {
    // dismissed or not allowed: nothing to do
  }
}

/** Rendered once in the root layout only to load this module (and its listener) on every page. */
export function InstallListener() {
  return null;
}

/** In the exercise list, under the head; shown once there is at least one exercise. */
export function InstallHint({ hasExercises }: { hasExercises: boolean }) {
  const platform = useListHint();
  if (!hasExercises || !platform) return null;
  return (
    <InstallPrompt
      platform={platform}
      onInstall={install}
      onClose={() => {
        close();
        // The hint is gone; keep the keyboard in the list (first exercise).
        requestAnimationFrame(() => document.querySelector<HTMLElement>(".gt-ex__open")?.focus());
      }}
    />
  );
}

/** Profil: «App auf dem Homescreen» with a row that opens the hint again. */
export function InstallSection() {
  const platform = useAvailable();
  const [open, setOpen] = useState(false);
  const section = useRef<HTMLElement>(null);
  // Opening and closing swap the row for the hint; focus follows into the new one.
  const toggle = (next: boolean) => {
    setOpen(next);
    requestAnimationFrame(() =>
      section.current?.querySelector<HTMLElement>(next ? ".gt-install button" : "button")?.focus(),
    );
  };
  if (!platform) return null;
  return (
    <section className="gt-profile__section" ref={section}>
      <h2 className="label gt-dim">App auf dem Homescreen</h2>
      {open ? (
        <InstallPrompt
          platform={platform}
          onInstall={() => {
            toggle(false);
            install();
          }}
          onClose={() => toggle(false)}
        />
      ) : (
        <Button variant="secondary" block icon="homescreen" onClick={() => toggle(true)}>
          So kommt die App auf den Homescreen
        </Button>
      )}
    </section>
  );
}
