"use client";

import * as React from "react";
import { Button, ChoiceChips, IconButton, SegmentedControl, Stepper, TextField } from "./controls";
import { DeltaChip, ProgressBars, StatRow, WeekRhythm } from "./history";
import { cx } from "./lib";
import { PhotoSlot, SettingRail, SettingsPlate, type Setting } from "./settings";
import { ActionBar, AppShell, ScreenHeader, ScreenTop, Sheet, TabBar } from "./shell";
import { PinStack, LoadNumber, stackOf } from "./stack";
import { ExerciseCard, LastSession, SessionEntry, SetRow } from "./training";
import { AppIcon, PhoneFrame } from "./webapp";

/* Übungen und Einstellungen aus lib/domain/seed.ts des Repos. Die Gewichte sind bewusst alltäglich. */
const MAX = 45;
const EX = [
  { id: "beinpresse", group: "Beine & Rumpf", name: "Beinpresse", when: "vor 5 Tagen", kg: 45, best: 45, settings: [{ name: "Sitz", value: "3" }, { name: "Lehne", value: "4" }, { name: "Schulter", value: "2" }] },
  { id: "legcurl", group: "Beine & Rumpf", name: "Leg curl / extension", when: "Offen: Leg extension", kg: 22.5, best: 25, settings: [{ name: "Sitz", value: "2" }, { name: "Winkel", value: "B" }], state: "partial" as const, progress: "1/2" },
  { id: "hyper", group: "Beine & Rumpf", name: "Hyperextension", when: "Noch nicht trainiert", settings: [{ name: "Rolle", value: "4" }, { name: "Winkel", value: "C" }] },
  { id: "latzug", group: "Oberkörper", name: "Latzug", when: "Heute erledigt", kg: 30, best: 30, settings: [{ name: "Polster", value: "4" }, { name: "Griff", value: "breit" }], state: "done" as const },
  { id: "ruderzug", group: "Oberkörper", name: "Ruderzug / Brustpresse", when: "vor 3 Tagen", kg: 25, best: 30, settings: [{ name: "Beugung", value: "4" }, { name: "Lehne", value: "5" }] },
  { id: "langhantel", group: "Oberkörper", name: "Langhantel Rack", when: "Noch nicht trainiert", settings: [] as Setting[] },
];
const BEIN: Setting[] = [{ name: "Sitz", value: "3" }, { name: "Rückenlehne", value: "4" }, { name: "Schulter", value: "2" }, { name: "Platte Fuss", value: "Mitte" }];

/** Gerätefotos nach Übung, zum Beispiel { beinpresse: "/geraete/beinpresse.jpg" }. */
export type Photos = Record<string, string | undefined>;

export function ScreenUebungen({ doneId, onOpen, selected, bare, photos }: { photos?: Photos; doneId?: string; onOpen?: (id: string) => void; selected?: string; bare?: boolean }) {
  const groups = Array.from(new Set(EX.map((e) => e.group)));
  return (
    <div className={cx("gt-screen", bare && "gt-screen--bare")}>
      <ScreenTop eyebrow="Hoi Kim" title="Übungen" action={<IconButton icon="plus" label="Neue Übung" tone="fill" />}>
        <TextField label="Übung suchen" className="gt-field--search" icon="suche" placeholder="Übung suchen" />
      </ScreenTop>
      {groups.map((g) => (
        <section key={g}><h2 className="label gt-dim gt-screen__h">{g}</h2><div className="gt-list">
          {EX.filter((e) => e.group === g).map((e) => (
            <ExerciseCard key={e.id} name={e.name} photo={photos?.[e.id]} settings={e.settings} progress={e.progress} selected={selected === e.id} kg={e.kg} max={e.best}
              when={doneId === e.id ? "Heute erledigt" : e.when} state={doneId === e.id ? "done" : e.state} onOpen={() => onOpen?.(e.id)} onLog={() => onOpen?.(e.id)} />
          ))}
        </div></section>
      ))}
    </div>
  );
}

export function ScreenDetail({ onBack, cta = true, photo }: { photo?: string; onBack?: () => void; cta?: boolean }) {
  return (
    <div className="gt-screen gt-screen--pushed">
      <ScreenHeader title="Beinpresse" reveal onBack={onBack} action={<IconButton icon="einstellungen" label="Einstellungen bearbeiten" tone="fill" />} />
      <ScreenTop joined>
        <div className="gt-detail__id"><div><p className="label">Beine & Rumpf</p><h1 className="screen-title">Beinpresse</h1></div><PhotoSlot src={photo} size={64} onPick={() => {}} /></div>
        <div><SettingsPlate settings={BEIN} /><LastSession when="vor 5 Tagen" max={MAX} sets={[{ reps: 12, weight: 35 }, { reps: 10, weight: 40 }, { reps: 8, weight: 45 }]} /></div>
      </ScreenTop>
      <p className="text gt-detail__note">Fersen flach lassen, Knie nicht ganz durchstrecken.</p>
      <section><div className="gt-row"><h2 className="label gt-dim">Letzte 6 Trainings</h2><DeltaChip kind="up">15 kg</DeltaChip></div>
        <div className="gt-card"><ProgressBars bars={[{ label: "7.5.", kg: 30 }, { label: "14.5.", kg: 30 }, { label: "21.5.", kg: 35 }, { label: "28.5.", kg: 40 }, { label: "4.6.", kg: 40 }, { label: "12.6.", kg: 45 }]} /></div></section>
      <section><h2 className="label gt-dim gt-screen__h">Verlauf</h2><div className="gt-list">
        <SessionEntry day="12" month="Juni" title="vor 5 Tagen" max={MAX} sets={[{ reps: 12, weight: 35 }, { reps: 10, weight: 40 }, { reps: 8, weight: 45 }]} />
        <SessionEntry day="4" month="Juni" title="vor 1 Woche" max={MAX} sets={[{ reps: 12, weight: 30 }, { reps: 10, weight: 35 }, { reps: 8, weight: 40 }]} note="Tempo bewusst langsam" />
      </div></section>
      {cta ? <ActionBar><Button block size="lg" icon="plus">Training eintragen</Button></ActionBar> : null}
    </div>
  );
}

export function ScreenEintragen({ onSave, onBack, startStack }: { onSave?: () => void; onBack?: () => void; startStack?: boolean }) {
  const [sets, set] = React.useState([{ reps: "12", weight: "35" }, { reps: "10", weight: "40" }, { reps: "8", weight: "45" }]);
  const [act, setAct] = React.useState(2);
  const [stack, setStack] = React.useState(!!startStack);
  const kg = parseFloat(sets[act]?.weight) || 0;
  const pick = React.useRef<HTMLDivElement>(null);
  /* Beim Öffnen steht der Pin in der Mitte, auch wenn der Stapel höher ist als das Sheet. */
  React.useEffect(() => {
    const body = stack ? pick.current?.closest<HTMLElement>(".gt-sheet__body") : null, pin = pick.current?.querySelector<HTMLElement>(".gt-pin");
    if (body && pin) body.scrollTop += pin.getBoundingClientRect().top - body.getBoundingClientRect().top - body.clientHeight / 2;
  }, [stack]);
  return (
    <div className="gt-screen gt-screen--pushed">
      <ScreenHeader title="Training eintragen" subtitle="Beinpresse, heute" backLabel="Abbrechen" onBack={onBack} action={<IconButton icon="kalender" label="Datum ändern, heute" tone="fill" />} />
      <section><h2 className="label gt-screen__h">Sätze</h2><div className="gt-list">
        {sets.map((s, i) => (
          <SetRow key={i} index={i + 1} {...s} max={MAX} active={act === i} onFocus={() => setAct(i)} onPickWeight={() => setStack(true)}
            onChange={(n) => set(sets.map((x, k) => (k === i ? n : x)))}
            onRemove={sets.length > 1 ? () => { set(sets.filter((_, k) => k !== i)); setAct(0); } : undefined} />
        ))}
        <Button variant="secondary" block icon="plus" onClick={() => { set([...sets, { ...sets[sets.length - 1] }]); setAct(sets.length); }}>Satz hinzufügen</Button>
      </div></section>
      <TextField label="Was soll beim nächsten Mal anders sein?" multiline />
      <ActionBar><Button block size="lg" onClick={onSave}>Sichern</Button></ActionBar>
      <Sheet open={stack} title={`Satz ${act + 1}`} aside={<LoadNumber kg={kg} max={MAX} size="lg" />} onClose={() => setStack(false)} actions={<Button block size="lg" onClick={() => setStack(false)}>Übernehmen</Button>}>
        <div ref={pick} className="gt-pick">
          <PinStack weights={stackOf(5, 75, 5)} value={kg} plateHeight={24} lift={12} onChange={(w) => set(sets.map((x, k) => (k === act ? { ...x, weight: String(w) } : x)))} /></div>
      </Sheet>
    </div>
  );
}

export function ScreenEinstellen() {
  const [v, setV] = React.useState<Record<string, string>>({ Beugung: "4", Streckung: "6", Lehne: "5" });
  const [variant, setVariant] = React.useState("Ruderzug");
  const [goal, setGoal] = React.useState({ s: 3, r: 10 });
  const pos = ["1", "2", "3", "4", "5", "6", "7", "8"];
  return (
    <div className="gt-screen gt-screen--pushed">
      <ScreenHeader title="Einstellungen" subtitle="Ruderzug / Brustpresse" backLabel="Abbrechen" />
      <SegmentedControl label="Variante" options={["Ruderzug", "Brustpresse"]} value={variant}
        onChange={(x) => { setVariant(x); setV(x === "Ruderzug" ? { Beugung: "4", Streckung: "6", Lehne: "5" } : { Beugung: "2", Streckung: "5", Lehne: "2" }); }} />
      <div className="gt-card gt-card--rails">{Object.keys(v).map((k) => <SettingRail key={k} name={k} positions={pos} value={v[k]} onChange={(n) => setV({ ...v, [k]: n })} onEdit={() => {}} />)}
        <Button variant="ghost" icon="plus">Eigenschaft hinzufügen</Button></div>
      <section><h2 className="label gt-dim gt-screen__h">Ziel</h2><div className="gt-two">
        <Stepper label="Sätze" value={goal.s} min={1} max={10} onChange={(s) => setGoal({ ...goal, s })} /><Stepper label="Wdh" value={goal.r} min={1} max={50} onChange={(r) => setGoal({ ...goal, r })} /></div></section>
      <TextField label="Zu beachten" multiline defaultValue="Schulterblätter aktiv zusammenziehen." />
      <ActionBar><Button block size="lg">Sichern</Button></ActionBar>
    </div>
  );
}

export function ScreenVerlauf({ bare }: { bare?: boolean }) {
  return (
    <div className={cx("gt-screen", bare && "gt-screen--bare")}>
      <ScreenTop title="Verlauf"><p className="gt-gain"><span className="title">Beinpresse</span><span className="num-xl gt-num">+15<small> kg</small></span><span className="label">seit dem 7. Mai</span></p></ScreenTop>
      <section><h2 className="label gt-dim gt-screen__h">Fortschritt</h2><div className="gt-list">
        {([["Beinpresse", 45, 45, "up", "15 kg"], ["Latzug", 30, 30, "up", "5 kg"], ["Leg extension", 20, 20, "hold", "gehalten"], ["Back curl", 15, 15, "new", "neu"]] as const).map(([n, kg, best, k, t]) => (
          <StatRow key={n} label={n} value={<LoadNumber kg={kg} max={best} size="lg" />}><DeltaChip kind={k}>{t}</DeltaChip></StatRow>
        ))}</div></section>
      <section><h2 className="label gt-dim gt-screen__h">Trainingstage pro Woche</h2><div className="gt-card">
        <WeekRhythm weeks={[["17", 1], ["18", 2], ["19", 0], ["20", 2], ["21", 3], ["22", 2], ["23", 3], ["24", 2]].map(([l, c]) => ({ label: String(l), count: Number(c) }))} /></div></section>
      <section><h2 className="label gt-dim gt-screen__h">Anzahl Trainings</h2><div className="gt-list">
        <StatRow label="Diese Woche" value="2" /><StatRow label="Total" value="41" /><StatRow label="Wochen in Serie" value="5" /></div></section>
    </div>
  );
}

export function ScreenSignUp() {
  return (
    <div className="gt-screen gt-screen--auth" data-theme="light">
      <AppIcon size={72} />
      <div><h1 className="screen-title">Konto erstellen</h1><p className="text gt-dim">Damit du deine Einstellungen und Trainings auf Handy und Computer hast.</p></div>
      <TextField label="E-Mail" type="email" placeholder="du@beispiel.ch" />
      <TextField label="Passwort" type="password" hint="Mindestens 8 Zeichen." />
      <Button block size="lg">Konto erstellen</Button>
      <Button variant="ghost" block>Ich habe schon ein Konto</Button>
    </div>
  );
}

/** Ein Screen mit Tab-Leiste im Telefon. */
export function TabScreen({ tab = "uebungen", children }: { tab?: string; children: React.ReactNode }) {
  return <div className="gt-app gt-app--phone"><div className="gt-app__scroll" tabIndex={0}>{children}</div><TabBar value={tab} onChange={() => {}} /></div>;
}

/** Schaustück: die wichtigsten Screens auf Handy und Desktop. */
export function AppScreens({ photos }: { photos?: Photos } = {}) {
  const [tab, setTab] = React.useState("uebungen");
  return (
    <div className="gt-showcase">
      <div className="gt-showcase__phones">
        <figure><PhoneFrame width={312} height={880}><TabScreen><ScreenUebungen photos={photos} /></TabScreen></PhoneFrame><figcaption className="caption">Übungen</figcaption></figure>
        <figure><PhoneFrame width={312} height={880}><div className="gt-app gt-app--phone"><ScreenDetail photo={photos?.beinpresse} /></div></PhoneFrame><figcaption className="caption">Gerät ablesen</figcaption></figure>
        <figure><PhoneFrame width={312} height={880}><div className="gt-app gt-app--phone"><ScreenEintragen /></div></PhoneFrame><figcaption className="caption">Training eintragen</figcaption></figure>
        <figure><PhoneFrame width={312} height={880}><div className="gt-app gt-app--phone"><ScreenEintragen startStack /></div></PhoneFrame><figcaption className="caption">Gewicht am Stapel wählen</figcaption></figure>
        <figure><PhoneFrame width={312} height={880}><div className="gt-app gt-app--phone"><ScreenEinstellen /></div></PhoneFrame><figcaption className="caption">Gerät einstellen</figcaption></figure>
        <figure><PhoneFrame width={312} height={880}><TabScreen tab="verlauf"><ScreenVerlauf /></TabScreen></PhoneFrame><figcaption className="caption">Verlauf</figcaption></figure>
      </div>
      <figure className="gt-showcase__desk">
        <div className="gt-window"><AppShell tab={tab} onTab={setTab} detail={<ScreenDetail photo={photos?.beinpresse} />}>
          {tab === "verlauf" ? <ScreenVerlauf bare /> : <ScreenUebungen bare selected="beinpresse" photos={photos} />}</AppShell></div>
        <figcaption className="caption">Ab 1080px: Liste und Gerät nebeneinander</figcaption>
      </figure>
    </div>
  );
}
