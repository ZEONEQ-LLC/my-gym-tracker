"use client";

// Whether the app runs installed from the home screen (no browser bar). False
// on the server and during hydration, so nothing mismatches; the value then
// follows the display mode without an effect.

import { useSyncExternalStore } from "react";

const QUERY = "(display-mode: standalone)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia?.(QUERY);
  mq?.addEventListener?.("change", onChange);
  return () => mq?.removeEventListener?.("change", onChange);
}

/** Read once, outside React (e.g. in the install hint's store). */
export function isStandalone(): boolean {
  // navigator.standalone: older iPhones, which don't report the display mode.
  return (
    window.matchMedia?.(QUERY).matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function useStandalone(): boolean {
  return useSyncExternalStore(subscribe, isStandalone, () => false);
}
