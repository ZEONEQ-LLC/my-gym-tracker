// Pure view-model selectors — direct ports of the prototype's vm* methods.
// Framework- and storage-agnostic: given GymData (+ params) they return plain
// objects ready for rendering. Accent fills use the CSS variable `--accent` so
// the active theme applies automatically.

import { fmtBarLabel, fmtDate, fmtDateLong, fmtDay, fmtMon, fmtMonLong, fmtRel, isoOf, isoWeek, parseD, todayISO, weekStart } from "./date";
import { AVATARS, type AvatarKey, isAvatarKey } from "./avatars";
import { categoryOf, groupOrder } from "./categories";
import { DEFAULT_VARIANT, Exercise, GymData, HistoryEntry, Profile, SetEntry } from "./types";

const ACCENT = "var(--accent, #117a57)";

// ---------- small helpers ----------

export function topW(sets: SetEntry[]): number {
  return sets.length ? Math.max(...sets.map((s) => Number(s.weight) || 0)) : 0;
}

export function repsText(sets: SetEntry[]): string {
  const n = sets.length;
  const reps = sets.map((s) => s.reps).join("·");
  return (n === 1 ? "1 Satz" : n + " Sätze") + " · " + reps + " Wdh";
}

// ---------- archive ----------

export function isArchived(ex: Exercise): boolean {
  return !!ex.archivedAt;
}

/** Exercises shown in the list. Archived ones stay in data (stats, Verlauf). */
export function activeExercises(data: GymData): Exercise[] {
  return data.exercises.filter((e) => !isArchived(e));
}

export type ArchivedCardVM = {
  id: string;
  name: string;
  group: string;
  photo: string | null;
  sub: string;
};

/** Archive screen: most recently archived first. */
export function vmArchive(data: GymData): ArchivedCardVM[] {
  return data.exercises
    .filter(isArchived)
    .slice()
    .sort((a, b) => ((a.archivedAt ?? "") < (b.archivedAt ?? "") ? 1 : -1))
    .map((d) => {
      const n = (d.history || []).length;
      return {
        id: d.id,
        name: d.name,
        group: categoryOf(d),
        photo: d.photo || null,
        sub: n === 0 ? "Keine Trainings" : n === 1 ? "1 Training" : n + " Trainings",
      };
    });
}

// ---------- exercise list (Übungen) ----------

/** One exercise in the list. The names match the props of gt's ExerciseCard. */
export type ListCardVM = {
  id: string;
  name: string;
  photo: string | null;
  /** done: every variant (or the exercise, if it has none) was trained today. */
  state: "open" | "partial" | "done";
  /** "1/2"-style counter for a partial day. */
  progress?: string;
  /** Quick-log target: the first variant still open today, if any. */
  logHref: string;
  /** When it was trained last, or what is still open today. */
  when: string;
  /** Machine settings, last and best top weight of the variant `logHref` opens. */
  settings: { name: string; value: string }[];
  kg?: number;
  max?: number;
};

export type ListGroupVM = { name: string; items: ListCardVM[] };

export function vmGroups(data: GymData, search: string): ListGroupVM[] {
  const q = search.trim().toLowerCase();
  const today = todayISO();
  const res: ListGroupVM[] = [];
  const active = activeExercises(data);
  for (const g of groupOrder(active)) {
    const items = active
      .filter((d) => categoryOf(d) === g && (!q || d.name.toLowerCase().includes(q)))
      .map((d) => listCard(d, today));
    if (items.length) res.push({ name: g, items });
  }
  return res;
}

/** The first exercise as the list shows it (order of groups, then of exercises), or null. */
export function firstListedId(data: GymData): string | null {
  return vmGroups(data, "")[0]?.items[0]?.id ?? null;
}

function listCard(d: Exercise, today: string): ListCardVM {
  const p = progressToday(d, today);
  const state = p.complete ? "done" : p.done > 0 ? "partial" : "open";
  const shown = d.variants?.length ? (p.open[0] ?? d.variants[0]) : DEFAULT_VARIANT;
  const newest = (d.history || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const ofShown = newest.filter((e) => !d.variants?.length || e.variant === shown);
  const settings = Object.entries(d.settings?.[shown] ?? {})
    .map(([name, value]) => ({ name, value: String(value ?? "").trim() }))
    .filter((s) => s.value && s.value !== "—");
  return {
    id: d.id,
    name: d.name,
    photo: d.photo || null,
    state,
    progress: state === "partial" ? p.done + "/" + p.total : undefined,
    logHref:
      "/uebung/" + d.id + "/eintragen" + (p.open.length ? "?v=" + encodeURIComponent(p.open[0]) : ""),
    when:
      state === "done"
        ? "Heute erledigt"
        : state === "partial"
          ? "Offen: " + p.open.join(", ")
          : newest[0]
            ? fmtRel(newest[0].date)
            : "Noch nicht trainiert",
    settings,
    kg: ofShown[0] ? topW(ofShown[0].sets) : undefined,
    max: ofShown.length ? Math.max(...ofShown.map((e) => topW(e.sets))) : undefined,
  };
}

export type DayProgress = {
  /** Variants trained on the day (1 for an exercise without variants). */
  done: number;
  /** Variants to train (1 for an exercise without variants). */
  total: number;
  complete: boolean;
  /** Variants still open, in the exercise's order (empty without variants). */
  open: string[];
};

/**
 * Per-day progress of an exercise. With variants it only counts as done once
 * every variant was logged that day; spreading variants over several days
 * leaves each of those days partial. Entries filed under a variant name the
 * exercise no longer has don't count.
 */
export function progressToday(ex: Exercise, day: string = todayISO()): DayProgress {
  const entries = (ex.history || []).filter((e) => e.date === day);
  if (!ex.variants || !ex.variants.length) {
    const done = entries.length ? 1 : 0;
    return { done, total: 1, complete: done === 1, open: [] };
  }
  const trained = new Set(entries.map((e) => e.variant));
  const open = ex.variants.filter((v) => !trained.has(v));
  const total = ex.variants.length;
  const done = total - open.length;
  return { done, total, complete: open.length === 0, open };
}

/** Done-today flag for a single exercise (derived, never stored). */
export function isDoneToday(ex: Exercise): boolean {
  return progressToday(ex).complete;
}

// ---------- progress delta (shared by Gerät and Verlauf) ----------

export type DeltaKind = "up" | "down" | "hold" | "new";

/**
 * Change of the top weight between the first and the last training, in
 * chronological order. One training is "new"; no change is "hold".
 */
export function progressDelta(chron: HistoryEntry[]): { kind: DeltaKind; kg: number } {
  if (chron.length < 2) return { kind: "new", kg: 0 };
  const kg = topW(chron[chron.length - 1].sets) - topW(chron[0].sets);
  return { kind: kg > 0 ? "up" : kg < 0 ? "down" : "hold", kg };
}

/** Text of gt's DeltaChip, next to its arrow icon: "15 kg", "gehalten", "neu". */
export function deltaChipText(d: { kind: DeltaKind; kg: number }): string {
  if (d.kind === "new") return "neu";
  if (d.kind === "hold") return "gehalten";
  return fmtNum(Math.abs(d.kg)) + " kg";
}

/** Decimal point, no trailing zeros: 22.5, 45. */
function fmtNum(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/** Own best top weight in an exercise or one of its variants: the `max` of
 *  every LoadNumber (list, Gerät, Eintragen), so all screens weigh alike. */
export function bestTopWeight(ex: Exercise, key: string): number {
  const hist = (ex.history || []).filter((e) => !ex.variants?.length || e.variant === key);
  return hist.length ? Math.max(...hist.map((e) => topW(e.sets))) : 0;
}

/** «heute» or «12. Juni»: which day a training is filed under. */
export function sessionDayText(iso: string): string {
  return iso === todayISO() ? "heute" : fmtDate(iso);
}

// ---------- exercise detail (Gerät) ----------

export type DetailSessionVM = {
  id: string;
  day: string;
  month: string;
  /** Distance to today, the session's title: "vor 5 Tagen". */
  rel: string;
  note: string;
  sets: SetEntry[];
};

export type DetailVM = {
  group: string;
  name: string;
  photo: string | null;
  hasVariants: boolean;
  variants: string[];
  /** Settings of the shown variant; empty values stay ("" shows as a dash). */
  settings: { name: string; value: string }[];
  /** Target, e.g. "3 × 10". */
  goal: string;
  note: string;
  /** Newest training of the shown variant, if any. */
  last: { rel: string; sets: SetEntry[] } | null;
  /** Newest first. */
  history: DetailSessionVM[];
  /** Top weight of the last six trainings, oldest first. */
  bars: { label: string; kg: number }[];
  /** First to last bar. */
  delta: { kind: DeltaKind; text: string };
  /** Own best top weight in this exercise or variant (LoadNumber's max). */
  best: number;
};

export function vmDetail(ex: Exercise, key: string): DetailVM {
  const raw = (ex.settings && ex.settings[key]) || {};
  const settings = Object.keys(raw).map((name) => {
    const v = String(raw[name] ?? "").trim();
    return { name, value: v === "—" ? "" : v };
  });

  const hist = (ex.history || []).filter((e) => (ex.variants?.length ? e.variant === key : true));
  const newest = hist.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const history: DetailSessionVM[] = newest.map((e) => ({
    id: e.id,
    day: fmtDay(e.date),
    month: fmtMonLong(e.date),
    rel: fmtRel(e.date),
    note: (e.note || "").trim(),
    sets: e.sets,
  }));

  const chron = newest.slice(0, 6).reverse();
  const bars = chron.map((e) => ({ label: fmtBarLabel(e.date), kg: topW(e.sets) }));
  const d = progressDelta(chron);

  return {
    group: categoryOf(ex),
    name: ex.name,
    photo: ex.photo || null,
    hasVariants: !!ex.variants?.length,
    variants: ex.variants ?? [],
    settings,
    goal: (ex.targetSets || 3) + " × " + (ex.targetReps || 10),
    note: (ex.note || "").trim(),
    last: newest[0] ? { rel: fmtRel(newest[0].date), sets: newest[0].sets } : null,
    history,
    bars,
    delta: { kind: d.kind, text: deltaChipText(d) },
    best: hist.length ? Math.max(...hist.map((e) => topW(e.sets))) : 0,
  };
}

// ---------- single logged training (Trainingsdetail) ----------

export type EntryVM = {
  exerciseName: string;
  /** Variant name, only when the exercise has variants. */
  variant: string | null;
  dateLong: string;
  /** Day and month for questions about the training, e.g. "12. Juni". */
  dateShort: string;
  rel: string;
  sets: { n: number; reps: number; weight: number }[];
  /** Own best top weight in this exercise or variant (LoadNumber's max). */
  best: number;
  setCount: number;
  topWeight: number;
  /** Σ reps × weight, formatted de-CH (e.g. "3’150"). */
  volumeText: string;
  note: string;
  hasNote: boolean;
};

export function vmEntry(ex: Exercise, entryId: string): EntryVM | null {
  const e = (ex.history || []).find((h) => h.id === entryId);
  if (!e) return null;
  const volume = e.sets.reduce((sum, s) => sum + (Number(s.reps) || 0) * (Number(s.weight) || 0), 0);
  return {
    exerciseName: ex.name,
    variant: ex.variants?.length ? e.variant : null,
    dateLong: fmtDateLong(e.date),
    dateShort: fmtDate(e.date),
    rel: fmtRel(e.date),
    sets: e.sets.map((s, i) => ({ n: i + 1, reps: s.reps, weight: s.weight })),
    best: Math.max(
      topW(e.sets),
      ...(ex.history || []).filter((h) => !ex.variants?.length || h.variant === e.variant).map((h) => topW(h.sets)),
    ),
    setCount: e.sets.length,
    topWeight: topW(e.sets),
    volumeText: Math.round(volume).toLocaleString("de-CH"),
    note: e.note || "",
    hasNote: !!(e.note && e.note.trim()),
  };
}

// ---------- Verlauf ----------

/** One logged training in «Alle Trainings» (gt's SessionEntry). */
export type SessionListVM = {
  id: string;
  href: string;
  day: string;
  month: string;
  /** Exercise name, with the variant: «Ruderzug / Brustpresse, Brustpresse». */
  title: string;
  sets: SetEntry[];
  /** Own best in this exercise or variant, the same `max` as everywhere. */
  max: number;
  note: string;
};

/** Row key of a training: its variant, or DEFAULT_VARIANT for exercises without variants (and for old entries without a name). */
function variantKeyOf(ex: Exercise, e: HistoryEntry): string {
  return ex.variants?.length && e.variant ? e.variant : DEFAULT_VARIANT;
}

/** All trainings, newest first. Archived exercises and variants count too. */
export function vmSessions(data: GymData): SessionListVM[] {
  const all: { ex: Exercise; e: HistoryEntry; i: number }[] = [];
  let i = 0;
  for (const ex of data.exercises) for (const e of ex.history || []) all.push({ ex, e, i: i++ });
  all.sort((a, b) => (a.e.date === b.e.date ? b.i - a.i : a.e.date < b.e.date ? 1 : -1));
  // Own best per exercise or variant, grouped like the progress rows (for normal data the same as bestTopWeight).
  const best = new Map<string, number>();
  for (const { ex, e } of all) {
    const id = ex.id + "\u0000" + variantKeyOf(ex, e);
    best.set(id, Math.max(best.get(id) ?? 0, topW(e.sets)));
  }
  return all.map(({ ex, e }) => {
    const key = variantKeyOf(ex, e);
    const id = ex.id + "\u0000" + key;
    return {
      id: ex.id + "/" + e.id,
      href: `/uebung/${encodeURIComponent(ex.id)}/training/${encodeURIComponent(e.id)}`,
      day: fmtDay(e.date),
      month: fmtMon(e.date),
      title: key !== DEFAULT_VARIANT ? `${ex.name}, ${key}` : ex.name,
      sets: e.sets,
      max: best.get(id) ?? 0,
      note: (e.note || "").trim(),
    };
  });
}

/** One line in «Fortschritt»: an exercise, or one variant of it. */
export type ProgressRowVM = {
  key: string;
  /** The exercise, or for a variant its own name. */
  name: string;
  /** Top weight of the latest training. */
  kg: number;
  /** Own best in this exercise or variant. */
  max: number;
  delta: { kind: DeltaKind; text: string };
  sessions: number;
  /** Date of the first training. */
  first: string;
  gain: number;
};

/** The one number in the head: the biggest gain, else the training days. Never a loss. */
export type ProgressHeadVM =
  | { kind: "gain"; title: string; kg: string; since: string }
  | { kind: "days"; title: string; count: number; since: string };

export type ProgressVM = {
  hasData: boolean;
  head: ProgressHeadVM | null;
  rows: ProgressRowVM[];
  /** Eight weeks, the current one last; `label` is the ISO calendar week. */
  weeks: { label: string; count: number }[];
  /** Holes per week column: at least 4, more when a week had more training days. */
  weekRows: number;
  weekGoal: number;
  /** Training days this week. */
  thisWeek: number;
  /** Training days in total. */
  total: number;
  /** Weeks in a row with a training, counting back from this week (or last week, while this one is empty). */
  streak: number;
};

/**
 * Progress per exercise, and per variant for exercises with variants: comparing
 * all trainings of «Leg extension» (20 kg) and «Leg curl» (22.5 kg) would show
 * a gain of 2.5 kg that nobody made.
 */
export function progressRows(data: GymData): ProgressRowVM[] {
  const rows: ProgressRowVM[] = [];
  for (const ex of data.exercises) {
    const byKey = new Map<string, HistoryEntry[]>();
    for (const e of ex.history || []) {
      const k = variantKeyOf(ex, e);
      byKey.set(k, [...(byKey.get(k) || []), e]);
    }
    for (const [k, list] of byKey) {
      // Same day: the later entry in history counts as the later training, as in vmSessions.
      const chron = list
        .map((e, i) => ({ e, i }))
        .sort((a, b) => (a.e.date < b.e.date ? -1 : a.e.date > b.e.date ? 1 : a.i - b.i))
        .map((x) => x.e);
      const d = progressDelta(chron);
      rows.push({
        key: ex.id + "/" + k,
        name: k !== DEFAULT_VARIANT ? k : ex.name,
        kg: topW(chron[chron.length - 1].sets),
        max: Math.max(...chron.map((e) => topW(e.sets))),
        delta: { kind: d.kind, text: deltaChipText(d) },
        sessions: chron.length,
        first: chron[0].date,
        gain: d.kind === "new" ? 0 : d.kg,
      });
    }
  }
  return rows.sort((a, b) => b.gain - a.gain || b.sessions - a.sessions);
}

export function vmProgress(data: GymData, today: string = todayISO()): ProgressVM {
  const dates = data.exercises.flatMap((ex) => (ex.history || []).map((e) => e.date));
  const days = new Set(dates);
  const curWeek = weekStart(today);

  const daysByWeek = new Map<string, number>();
  days.forEach((iso) => {
    const k = isoOf(weekStart(iso));
    daysByWeek.set(k, (daysByWeek.get(k) || 0) + 1);
  });
  const weekAt = (back: number) => {
    const dt = new Date(curWeek);
    dt.setDate(dt.getDate() - back * 7);
    return dt;
  };
  const countAt = (dt: Date) => daysByWeek.get(isoOf(dt)) || 0;

  const weeks = [7, 6, 5, 4, 3, 2, 1, 0].map((back) => {
    const dt = weekAt(back);
    return { label: String(isoWeek(dt)), count: countAt(dt) };
  });

  let back = countAt(weekAt(0)) ? 0 : 1;
  let streak = 0;
  while (countAt(weekAt(back))) {
    streak++;
    back++;
  }

  const rows = progressRows(data);
  const best = rows.find((r) => r.delta.kind === "up");
  const firstDay = dates.length ? dates.reduce((a, b) => (a < b ? a : b)) : null;
  // «seit dem 7. Mai», with the year once it is not this year's.
  const since = (iso: string) => "seit dem " + fmtDate(iso) + (iso.slice(0, 4) !== today.slice(0, 4) ? " " + iso.slice(0, 4) : "");
  const head: ProgressHeadVM | null = best
    ? { kind: "gain", title: best.name, kg: fmtNum(best.gain), since: since(best.first) }
    : firstDay
      ? { kind: "days", title: "Trainingstage", count: days.size, since: since(firstDay) }
      : null;

  return {
    hasData: dates.length > 0,
    head,
    rows: rows.slice(0, 6),
    weeks,
    weekRows: Math.min(7, Math.max(4, ...weeks.map((w) => w.count))),
    weekGoal: 2,
    thisWeek: countAt(curWeek),
    total: days.size,
    streak,
  };
}

// ---------- avatar ----------

export type AvatarVM = { key: AvatarKey | null; label: string | null; spoken: string };

/** The avatar to draw. A null or unknown key (newer catalogue, old build) shows none. */
export function vmAvatar(profile: Profile): AvatarVM {
  const a = AVATARS.find((x) => x.key === profile.avatar);
  return a ? { key: a.key, label: a.label, spoken: `Avatar ${a.label}` } : { key: null, label: null, spoken: "Kein Avatar" };
}

/** Choices on Profil: «Keiner» first, then the visible catalogue. `value` is the resolved key. */
export function vmAvatarOptions(profile: Profile): {
  value: AvatarKey | null;
  options: { key: AvatarKey | null; label: string; spoken: string }[];
} {
  const visible = AVATARS.filter((a) => !("hidden" in a && a.hidden) || a.key === profile.avatar);
  return {
    value: isAvatarKey(profile.avatar) ? profile.avatar : null,
    options: [
      { key: null, label: "Keiner", spoken: "Kein Avatar" },
      ...visible.map((a) => ({ key: a.key, label: a.label, spoken: `Avatar ${a.label}` })),
    ],
  };
}

export { ACCENT };
