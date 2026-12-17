import * as React from "react";

/** Klassen zusammenfügen. */
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** 42.5 → "42.5", 40 → "40" (Schweizer Dezimalpunkt). */
export const fmtKg = (v: number) => String(Math.round(v * 100) / 100);

/**
 * Schriftachsen für ein Gewicht. t = 0 ist die leichteste, t = 1 die schwerste Zahl.
 * `floor` hebt die dünnste Stufe an, damit kleine Grössen lesbar bleiben.
 */
export function loadAxes(t: number, floor = 0): React.CSSProperties {
  const k = clamp(t);
  const wght = Math.round(100 + floor * 320 + k * (800 - floor * 320));
  const wdth = Math.round(62 + floor * 22 + k * (74 - floor * 22));
  return { fontVariationSettings: `"wght" ${wght}, "wdth" ${wdth}` };
}

/** Folgt der Systemeinstellung «Bewegung reduzieren», auch wenn sie unterwegs wechselt. */
export function useReducedMotion(): boolean {
  return React.useSyncExternalStore(watchMotion, () => window.matchMedia(REDUCED).matches, () => false);
}
const REDUCED = "(prefers-reduced-motion: reduce)";
function watchMotion(on: () => void) {
  const q = window.matchMedia(REDUCED);
  q.addEventListener("change", on);
  return () => q.removeEventListener("change", on);
}

/** Immer der neueste Wert, ohne einen Effekt neu zu starten. */
export function useLatest<T>(value: T) {
  const ref = React.useRef(value);
  React.useLayoutEffect(() => { ref.current = value; });
  return ref;
}

/** Nächster scrollender Vorfahre, sonst das Fenster. */
export function scrollParent(el: HTMLElement | null): HTMLElement | Window {
  let p = el?.parentElement ?? null;
  while (p && p !== document.body) {
    const o = getComputedStyle(p).overflowY;
    if (o === "auto" || o === "scroll") return p;
    p = p.parentElement;
  }
  return window;
}

export function viewBox(s: HTMLElement | Window) {
  if (s instanceof HTMLElement) {
    const r = s.getBoundingClientRect();
    return { top: r.top, height: r.height };
  }
  return { top: 0, height: window.innerHeight };
}

/**
 * Scroll-Fortschritt eines Elements, 0 bis 1.
 * mode "pin": Element ist höher als der Bildschirm, darin klebt etwas.
 * mode "pass": vom Eintritt unten bis zum Austritt oben.
 */
export function useScrollProgress(
  ref: React.RefObject<HTMLElement | null>,
  onProgress: (p: number) => void,
  mode: "pin" | "pass" = "pass",
) {
  const cb = useLatest(onProgress);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sp = scrollParent(el);
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const v = viewBox(sp);
      const p =
        mode === "pin"
          ? (v.top - r.top) / Math.max(1, r.height - v.height)
          : (v.top + v.height - r.top) / (r.height + v.height);
      cb.current(clamp(p));
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    sp.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      sp.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(raf);
    };
  }, [cb, mode, ref]);
}

/** Einmal true, sobald das Element zur Hälfte sichtbar ist. */
export function useSeen(ref: React.RefObject<HTMLElement | null>, threshold = 0.45): boolean {
  const [seen, set] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const sp = scrollParent(el);
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) set(true);
      },
      { root: sp instanceof HTMLElement ? sp : null, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

/** Kurzes Klicken in der Hand, wo das Gerät es kann (Android). */
export const tick = () => {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* Vibration ist Zugabe */
  }
};
