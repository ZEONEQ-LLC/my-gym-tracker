"use client";

import * as React from "react";
import { Anchor, Button, Icon, SegmentedControl } from "./controls";
import { clamp, cx, fmtKg, loadAxes, scrollParent, useReducedMotion, useLatest, useScrollProgress, useSeen } from "./lib";
import { MachineFigure, SettingRail } from "./settings";
import { ScreenDetail, ScreenEintragen, ScreenUebungen, TabScreen, type Photos } from "./screens";
import { PinStack, stackOf } from "./stack";
import { AppIcon, PhoneFrame, Wordmark } from "./webapp";

/* ---------- Effekt: Magnesia-Staub ---------- */

export type ChalkHandle = { burst: (x: number, y: number, power?: number) => void };
type Grain = { x: number; y: number; vx: number; vy: number; r: number; a: number; life: number; puff: boolean };

/** Leinwand über einem Abschnitt. `burst` stösst an einer Stelle Staub aus; ohne Staub ruht sie. */
export const ChalkDust = React.forwardRef<ChalkHandle, { className?: string }>(function ChalkDust({ className }, ref) {
  const cv = React.useRef<HTMLCanvasElement>(null);
  const grains = React.useRef<Grain[]>([]);
  const raf = React.useRef(0);
  const still = useReducedMotion();
  const stillRef = useLatest(still);
  const run = React.useCallback(function frame() {
    const c = cv.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const list = grains.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life -= p.puff ? 0.011 : 0.016;
      if (p.life <= 0) { list.splice(i, 1); continue; }
      p.vx *= 0.965; p.vy = p.vy * 0.965 + (p.puff ? -0.004 : 0.035);
      p.x += p.vx; p.y += p.vy;
      const a = p.a * p.life;
      if (p.puff) {
        const r = p.r * (1.9 - p.life);
        const s = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        s.addColorStop(0, `rgba(255,255,255,${a})`); s.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = s; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
      } else { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    }
    raf.current = list.length ? requestAnimationFrame(frame) : 0;
  }, []);
  React.useImperativeHandle(ref, () => ({
    burst(x, y, power = 1) {
      if (stillRef.current) return;
      const n = Math.round(46 * power);
      for (let i = 0; i < n; i++) {
        const puff = i % 5 === 0, side = Math.random() < 0.5 ? -1 : 1;
        grains.current.push({ x: x + (Math.random() - 0.5) * 60, y, vx: side * (0.6 + Math.random() * 5.2) * power, vy: -Math.random() * (puff ? 1.1 : 3.4) * power, r: puff ? 16 + Math.random() * 30 : 0.6 + Math.random() * 1.7, a: puff ? 0.17 : 0.85, life: 0.6 + Math.random() * 0.4, puff });
      }
      if (!raf.current) raf.current = requestAnimationFrame(run);
    },
  }), [run, stillRef]);
  React.useEffect(() => {
    if (still) grains.current = [];
    return () => cancelAnimationFrame(raf.current);
  }, [still]);
  return <canvas ref={cv} className={cx("gt-dust", className)} aria-hidden />;
});

/* ---------- Kopf ---------- */

export function LandingNav({ signupHref = "#", loginHref = "#" }: { signupHref?: string; loginHref?: string }) {
  const ref = React.useRef<HTMLElement>(null);
  /* Auf dem Handy steht der Knopf nie doppelt: oben erst, wenn der im Hero weggescrollt ist. */
  const [hero, setHero] = React.useState(true);
  React.useEffect(() => {
    const btn = ref.current?.parentElement?.querySelector(".gt-hero__cta");
    if (!btn) { const id = requestAnimationFrame(() => setHero(false)); return () => cancelAnimationFrame(id); }
    const sp = scrollParent(ref.current);
    const io = new IntersectionObserver((e) => setHero(e[e.length - 1].isIntersecting), { root: sp instanceof HTMLElement ? sp : null, rootMargin: "-64px 0px 0px 0px" });
    io.observe(btn);
    return () => io.disconnect();
  }, []);
  return (
    <header ref={ref} className="gt-lnav" data-theme="dark" data-hero={hero || undefined}>
      <a href="#top" className="gt-lnav__home" aria-label="Gym Tracker, Startseite"><Wordmark size={18} /></a>
      <nav aria-label="Seite"><Anchor className="label gt-lnav__link" href={loginHref}>Anmelden</Anchor><Button href={signupHref}>Konto erstellen</Button></nav>
    </header>
  );
}

const SIGNUP_NOTE = "Kostenlos. Du brauchst nur E-Mail und Passwort.";

/* ---------- Hero: Stapel, Schlagzeile, Staub ---------- */

const HERO = stackOf(5, 75, 10);
/* Auf dem Handy fehlen die zwei leichtesten Platten, damit der Pin im ersten Bild liegt. */
const HERO_SMALL = stackOf(25, 75, 10);
const HERO_KG = 45;

export function HeroStage({ signupHref = "#", moreHref = "#ablauf" }: { signupHref?: string; moreHref?: string }) {
  const still = useReducedMotion();
  const root = React.useRef<HTMLElement>(null);
  const tilt = React.useRef<HTMLDivElement>(null);
  const dust = React.useRef<ChalkHandle>(null);
  const [run, setRun] = React.useState({ kg: 5, up: false });
  const [hands, setHands] = React.useState(false);
  /* Ohne Bewegung steht das Ergebnis sofort da, bis jemand selbst zieht. */
  const { kg, up } = still && !hands ? { kg: HERO_KG, up: true } : run;
  const [ph, setPh] = React.useState(50);
  const weights = ph > 36 ? HERO : HERO_SMALL;
  const touched = React.useRef(false);
  const own = (kg: number, up: boolean) => { touched.current = true; setHands(true); setRun({ kg, up }); };

  React.useEffect(() => {
    const el = root.current!;
    const ro = new ResizeObserver(() => setPh(el.clientWidth >= 1080 ? 50 : el.clientWidth >= 720 ? 46 : 36));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const puff = React.useCallback((power: number) => {
    const el = root.current, st = tilt.current;
    if (!el || !st) return;
    const a = el.getBoundingClientRect(), b = st.getBoundingClientRect();
    const s = a.width / el.offsetWidth || 1;
    dust.current?.burst((b.left - a.left + b.width / 2) / s, (b.bottom - a.top) / s - 6, power);
  }, []);

  /* Ein Auftritt: Pin läuft auf 45, hebt, setzt ab, hebt und bleibt. */
  React.useEffect(() => {
    if (still) return;
    const setUp = (up: boolean) => setRun((r) => ({ ...r, up }));
    const t: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, f: () => void) => t.push(setTimeout(() => !touched.current && f(), ms));
    for (let i = 1; HERO[i] <= HERO_KG; i++) at(350 + i * 130, () => setRun({ kg: HERO[i], up: false }));
    at(1250, () => setUp(true));
    at(2350, () => setUp(false));
    at(2760, () => puff(1));
    at(3250, () => setUp(true));
    return () => t.forEach(clearTimeout);
  }, [still, puff]);

  const move = (e: React.PointerEvent) => {
    if (still || e.pointerType === "touch" || !root.current || !tilt.current) return;
    const r = root.current.getBoundingClientRect();
    tilt.current.style.setProperty("--mx", String(((e.clientX - r.left) / r.width - 0.5) * 2));
    tilt.current.style.setProperty("--my", String(((e.clientY - r.top) / r.height - 0.5) * 2));
  };

  return (
    <section ref={root} className="gt-hero" data-theme="light" onPointerMove={move}>
      <div className="gt-hero__in">
        <div className="gt-hero__text">
          <h1><span className="title gt-hero__machine">Beinpresse</span>Sitz 3.<br />Lehne 4.<br /><span className="gt-num gt-hero__kg" style={loadAxes(0.25 + (kg - 5) / 60)}>{fmtKg(kg)}</span> kg.</h1>
          <p className="lead">Trag in der App ein, wie das Gerät eingestellt war und wie viel Gewicht du genommen hast. Beim nächsten Training liest du es ab.</p>
          <div className="gt-hero__cta"><Button size="lg" href={signupHref}>Konto erstellen</Button><a className="gt-link label" href={moreHref}>So funktionierts</a></div>
          <p className="caption gt-hero__note">{SIGNUP_NOTE}</p>
        </div>
        <div className="gt-hero__rig"><div ref={tilt} className="gt-hero__tilt">
          <PinStack weights={weights} value={kg} plateHeight={ph} room={ph} lift={up ? ph * 0.9 : 0} rods pinSide="left" label="Gewicht am Stapel"
            onChange={(v) => own(v, false)}
            onSet={(v) => { puff(0.8); own(v, true); }} />
        </div></div>
      </div>
      <ChalkDust ref={dust} />
    </section>
  );
}

/* ---------- Gerät einstellen ---------- */

const POS = ["1", "2", "3", "4", "5", "6", "7", "8"];
const VARIANTS: Record<string, { seat: string; back: string; kg: number }> = {
  Brustpresse: { seat: "4", back: "5", kg: 20 }, Schulterpresse: { seat: "6", back: "2", kg: 15 },
};

export function SetupLab({ id = "geraet" }: { id?: string }) {
  const [variant, setVariant] = React.useState("Brustpresse");
  const [v, set] = React.useState(VARIANTS);
  const c = v[variant];
  const up = (p: Partial<typeof c>) => set({ ...v, [variant]: { ...c, ...p } });
  return (
    <section id={id} className="gt-lab" data-theme="light"><div className="gt-wrap gt-lab__in">
      <div className="gt-lab__text"><h2 className="gt-h2">Auf welcher Stufe war der Sitz?</h2>
        <p className="lead">Jedes Gerät hat andere Hebel. Du trägst ein, was sich verstellen lässt: Sitz 4, Winkel B, Griff breit. Verschieb die Regler, dann bewegen sich Sitz und Lehne.</p></div>
      <div className="gt-lab__fig"><MachineFigure seat={+c.seat} back={+c.back} load={c.kg / 35} /></div>
      <div className="gt-lab__panel">
        <SegmentedControl label="Variante" options={Object.keys(VARIANTS)} value={variant} onChange={setVariant} />
        <SettingRail name="Sitz" positions={POS} value={c.seat} onChange={(seat) => up({ seat })} />
        <SettingRail name="Lehne" positions={POS} value={c.back} onChange={(back) => up({ back })} />
      </div>
    </div></section>
  );
}

/* ---------- Effekt: Der Zug (Scroll hebt den Stapel) ---------- */

const STEPS = [
  { t: "Gerät öffnen", d: "Zuoberst stehen die Einstellungen und dein letztes Gewicht. Du stellst ein und setzt dich." },
  { t: "Sätze eintragen", d: "Die Werte vom letzten Mal sind schon da. Du änderst nur, was heute anders war." },
  { t: "Sichern und weiter", d: "Die Übung ist für heute erledigt. In der Liste siehst du, was noch offen ist." },
];
const LIFT = stackOf(15, 75, 10);

export function LiftScroll({ id = "ablauf", photos }: { id?: string; photos?: Photos }) {
  const root = React.useRef<HTMLElement>(null);
  const bg = React.useRef<HTMLDivElement>(null);
  const phone = React.useRef<HTMLDivElement>(null);
  const [step, setStep] = React.useState(0);
  const [size, setSize] = React.useState({ w: 300, h: 830 });
  const still = useReducedMotion();
  /* Das Telefon ist so hoch wie der Platz darunter: Der orange Knopf ist immer im Bild. */
  React.useEffect(() => {
    const st = root.current!.firstElementChild as HTMLElement;
    const fit = () => {
      const top = phone.current!.offsetTop, side = st.clientWidth >= 720;
      st.style.setProperty("--zug-top", top + "px");
      const w = Math.min(300, st.clientWidth - 56);
      setSize({ w, h: Math.round(clamp((st.clientHeight - (side ? 112 : top + 18) - 16) / (w / 390), 420, 830)) });
    };
    const ro = new ResizeObserver(fit);
    ro.observe(st);
    return () => ro.disconnect();
  }, []);
  useScrollProgress(root, (p) => {
    setStep(Math.min(2, Math.floor(p * 2.999)));
    const el = bg.current;
    if (!el) return;
    const n = el.children.length;
    Array.from(el.children).forEach((c, i) => {
      const t = still ? (i < n - 2 ? 1 : 0) : clamp(p * 1.5 - i * 0.08);
      (c as HTMLElement).style.transform = `translateY(${-(t * t * (3 - 2 * t)) * 240 * (1 - i / (n * 1.6))}%)`;
    });
  }, "pin");
  return (
    <section ref={root} id={id} className="gt-zug" data-theme="dark"><div className="gt-zug__stick">
      <div className="gt-zug__clip" aria-hidden><div ref={bg} className="gt-zug__plates">{LIFT.map((w, i) => <div key={w}><span className="gt-num" style={loadAxes(i / (LIFT.length - 1))}>{w}</span></div>)}</div></div>
      <div className="gt-wrap gt-zug__in">
        <ol className="gt-zug__steps">{STEPS.map((s, i) => (
          <li key={s.t} data-on={i === step || undefined}><h2 className="gt-h2">{s.t}</h2><p className="lead">{s.d}</p></li>))}</ol>
        <div ref={phone} className="gt-zug__phone"><PhoneFrame width={size.w} height={size.h} label={`App-Screen: ${STEPS[step].t}`}>
          {[<div key="a" className="gt-app gt-app--phone"><ScreenDetail photo={photos?.beinpresse} /></div>, <div key="b" className="gt-app gt-app--phone"><ScreenEintragen /></div>,
            <TabScreen key="c"><ScreenUebungen doneId="beinpresse" photos={photos} /></TabScreen>].map((s, i) => (
            <div key={i} className="gt-zug__screen" data-state={i === step ? "on" : i < step ? "past" : "next"} ref={(el) => { el?.setAttribute("inert", ""); }}>{s}</div>))}
        </PhoneFrame></div>
      </div>
    </div></section>
  );
}

/* ---------- Effekt: Gewicht hat Gewicht ---------- */

const TL = [{ d: "21. Mai", kg: 35 }, { d: "28. Mai", kg: 40 }, { d: "4. Juni", kg: 40 }, { d: "12. Juni", kg: 45 }];
/* Gleicher Massstab wie ProgressBars: leichteste Zahl minus eine Platte bis Bestleistung. */
const tlLoad = (kg: number) => (kg - 30) / 15;

export function LoadTimeline() {
  const root = React.useRef<HTMLElement>(null);
  const nums = React.useRef<(HTMLSpanElement | null)[]>([]);
  const still = useReducedMotion();
  useScrollProgress(root, (p) => {
    nums.current.forEach((el, i) => {
      if (!el) return;
      const t = still ? 1 : clamp((p - 0.16 - i * 0.05) / 0.22);
      const ax = loadAxes(t * tlLoad(TL[i].kg));
      el.style.fontVariationSettings = String(ax.fontVariationSettings);
    });
  });
  return (
    <section ref={root} className="gt-tl"><div className="gt-wrap">
      <div className="gt-tl__text"><h2 className="gt-h2">Vier Trainings an der Beinpresse.</h2><p className="lead">Zu jeder Übung siehst du, ob du seit dem ersten Training mehr, gleich viel oder weniger Gewicht nimmst. Im Verlauf steht auch, an wie vielen Tagen pro Woche du trainiert hast.</p></div>
      <ol className="gt-tl__row" aria-label="Beinpresse, höchstes Gewicht">
        {TL.map((x, i) => <li key={x.d}><span ref={(e) => { nums.current[i] = e; }} className="gt-num gt-tl__kg" style={loadAxes(tlLoad(x.kg))}>{x.kg}</span><span className="label">kg am {x.d}</span></li>)}
      </ol>
    </div></section>
  );
}

/* ---------- Effekt: Aus dem Blatt wird die App ---------- */

const FORM = [
  { d: "28. Mai", reps: "10 / 8 / 6", kg: "30 / 35 / 40", top: 40 },
  { d: "4. Juni", reps: "12 / 10 / 8", kg: "30 / 35 / 40", top: 40 },
  { d: "12. Juni", reps: "12 / 10 / 8", kg: "35 / 40 / 45", top: 45 },
];

/** Das Trainingsblatt trennt sich an der Perforation: oben werden es die Einstellungen, unten die Trainings. */
export function PaperOrigin() {
  const form = React.useRef<HTMLElement>(null);
  const seen = useSeen(form, 0.75);
  return (
    <section className="gt-paper" data-theme="dark"><div className="gt-wrap gt-paper__in">
      <div className="gt-paper__text"><h2 className="gt-h2">Angefangen hat es auf Papier.</h2>
        <p className="lead">Das Vorbild war ein Trainingsblatt: eine Hälfte für die Einstellungen am Gerät, die andere für Datum, Sätze, Wiederholungen und Gewicht. So ist auch die App aufgebaut. Nur stehen beim Eintragen die Werte vom letzten Mal schon da.</p></div>
      <figure ref={form} data-app={seen || undefined}>
        <div className="gt-form" data-theme="light" role="img" aria-label="Zeichnung eines Trainingsblatts für die Beinpresse: Einstellungen und drei Trainings mit Datum, Sätzen, Wiederholungen und Gewicht">
          <div className="gt-form__half">
            <p className="gt-form__head"><span className="label">Trainingsblatt</span><span className="caption">Beinpresse</span></p>
            <dl className="gt-form__set">{[["Sitz", "3"], ["Lehne", "4"], ["Schulter", ""]].map(([n, v]) => <div key={n}><dt className="caption">{n}</dt><dd className="gt-num">{v}</dd></div>)}</dl>
          </div>
          <div className="gt-form__half">
            <div className="gt-form__row gt-form__row--head caption"><span>Datum</span><span>Sätze</span><span>Wdh</span><span>kg</span></div>
            {FORM.map((r) => <div key={r.d} className="gt-form__row"><span>{r.d}</span><span>3</span><span>{r.reps}</span><span className="gt-form__kg gt-num">{r.kg}</span></div>)}
            <div className="gt-form__row" /></div>
        </div>
        <figcaption className="caption">Zeichnung mit Beispielwerten</figcaption>
      </figure>
    </div></section>
  );
}

/* ---------- Effekt: Landung auf dem Homescreen ---------- */

export function HomescreenDrop() {
  const root = React.useRef<HTMLElement>(null);
  const seen = useSeen(root);
  const [os, setOs] = React.useState("iPhone");
  return (
    <section ref={root} className="gt-home" data-theme="light"><div className="gt-wrap gt-home__in">
      <div className="gt-home__text"><h2 className="gt-h2">Die App kommt ohne Store aufs Handy.</h2>
        <p className="lead">Sobald du ein Konto hast, legst du die Seite aus dem Browser auf den Homescreen. Von dort startet sie im Vollbild.</p>
        <SegmentedControl label="Handy" options={["iPhone", "Android"]} value={os} onChange={setOs} />
        <ol className="gt-home__steps">{(os === "iPhone"
          ? [["teilen", "In Safari auf «Teilen» tippen"], ["homescreen", "«Zum Home-Bildschirm» wählen"], ["check", "Mit «Hinzufügen» bestätigen"]]
          : [["menue", "In Chrome das Menü öffnen"], ["installieren", "«App installieren» wählen"]]
        ).map(([i, t]) => <li key={t} className="text"><span className="gt-install__key"><Icon name={i} size={22} /></span>{t}</li>)}</ol></div>
      <div className="gt-home__phone"><PhoneFrame width={290} height={720} label="Homescreen mit dem Icon von Gym Tracker">
        <div className="gt-homescreen" data-theme="light">{Array.from({ length: 20 }, (_, i) => i === 9
          ? <span key={"app" + os} className="gt-homescreen__slot" data-in={seen || undefined}><i /><AppIcon size={68} /><b className="micro">Gym Tracker</b></span>
          : <span key={i} className="gt-homescreen__tile"><i /></span>)}</div></PhoneFrame></div>
    </div></section>
  );
}

/* ---------- Fragen vor dem Sign-up ---------- */

const ASK = [
  { q: "Was kostet die App?", a: "Nichts. Zahlungsdaten musst du keine angeben." },
  { q: "Geht es auch ohne Geräte?", a: "Ja. Eine Übung braucht nur einen Namen. Foto und Einstellungen kannst du weglassen." },
  { q: "Was, wenn ich erst anfange?", a: "Lass dir die Geräte beim ersten Mal einstellen und trag die Werte gleich ein. Beim nächsten Training hast du sie dabei." },
  { q: "Was passiert mit meinen Daten?", a: "Es gibt keine Werbung und kein Tracking. Andere in der App sehen deine Einträge nicht. Im Profil kannst du dein Konto mit allen Einträgen löschen." },
];

export function SignUpQuestions({ items = ASK }: { items?: { q: string; a: string }[] }) {
  return (
    <section className="gt-ask" data-theme="dark"><div className="gt-wrap gt-ask__in">
      <h2 className="gt-h2">Bevor du ein Konto erstellst</h2>
      <dl className="gt-ask__list">{items.map((x) => <div key={x.q}><dt className="title">{x.q}</dt><dd className="text">{x.a}</dd></div>)}</dl>
    </div></section>
  );
}

/* ---------- Schluss ---------- */

export function CtaStage({ signupHref = "#" }: { signupHref?: string }) {
  const root = React.useRef<HTMLElement>(null);
  const seen = useSeen(root, 0.6);
  return (
    <section ref={root} className="gt-cta" data-theme="light" data-up={seen || undefined}>
      <div className="gt-wrap gt-cta__in"><h2 className="gt-h2">Fang mit einer Übung an.</h2><p className="lead">Die erste trägst du im nächsten Training ein, die anderen nach und nach.</p><Button size="lg" href={signupHref}>Konto erstellen</Button><p className="caption">{SIGNUP_NOTE}</p></div>
      <div className="gt-cta__plates" aria-hidden>{["Sitz 3", "Lehne 4", "45 kg"].map((w, i) => <div key={w}><span className="gt-num">{w}</span><i className="gt-cta__hole" />{i === 2 ? <span className="gt-cta__pin"><i className="gt-pin__rod" /><i className="gt-pin__knob" /></span> : null}</div>)}</div>
    </section>
  );
}

export function LandingFooter({ loginHref = "#", owner }: { loginHref?: string; owner?: string }) {
  return (
    <footer className="gt-foot" data-theme="dark"><div className="gt-wrap">
      <div><Wordmark size={18} />{owner ? <p className="caption">{owner}</p> : null}</div>
      <nav aria-label="Rechtliches" className="label"><Anchor href={loginHref}>Anmelden</Anchor><Anchor href="/datenschutz">Datenschutz</Anchor><Anchor href="/impressum">Impressum</Anchor></nav>
    </div></footer>
  );
}

/**
 * Hülle für jeden Landingpage-Abschnitt: liefert die Container-Breite und die Bildschirmhöhe.
 * Läuft im Fenster oder in einem scrollenden Container.
 */
export function LandingScope({ children }: { children: React.ReactNode }) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const sp = scrollParent(root.current);
    if (!(sp instanceof HTMLElement)) return;
    const fit = () => root.current?.style.setProperty("--screen", sp.clientHeight + "px");
    const ro = new ResizeObserver(fit);
    ro.observe(sp); fit();
    return () => ro.disconnect();
  }, []);
  return <div ref={root} className="gt-landing"><div className="gt-landing__in">{children}</div></div>;
}

/** Die ganze Landingpage. */
export function LandingPage({ signupHref = "/registrieren", loginHref = "/login", owner, photos }: { signupHref?: string; loginHref?: string; owner?: string; photos?: Photos }) {
  return (
    <LandingScope>
      <LandingNav signupHref={signupHref} loginHref={loginHref} />
      <main>
        <HeroStage signupHref={signupHref} />
        <LiftScroll photos={photos} />
        <SetupLab />
        <LoadTimeline />
        <PaperOrigin />
        <HomescreenDrop />
        <SignUpQuestions />
        <CtaStage signupHref={signupHref} />
      </main>
      <LandingFooter loginHref={loginHref} owner={owner} />
    </LandingScope>
  );
}
