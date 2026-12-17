"use client";

// Verlauf (design v2, Paket 5, Bild 06): one number in the head, lists below.
// No dashboard: no praise, no blame, no flame.

import { useMemo, useState, type CSSProperties } from "react";
import { Button } from "@/components/gt/controls";
import { DeltaChip, StatRow, WeekRhythm } from "@/components/gt/history";
import { EmptyState, ScreenTop } from "@/components/gt/shell";
import { LoadNumber } from "@/components/gt/stack";
import { SessionEntry } from "@/components/gt/training";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useGymData } from "@/lib/data/hooks";
import { vmProgress, vmSessions, type ProgressHeadVM } from "@/lib/domain/selectors";

const PAGE = 20;

export default function VerlaufPage() {
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const progress = useMemo(() => (data ? vmProgress(data) : null), [data]);
  const sessions = useMemo(() => (data ? vmSessions(data) : []), [data]);
  const [shown, setShown] = useState(PAGE);

  return (
    <div className="gt-screen gt-verlauf">
      <ScreenTop title="Verlauf">{progress?.head ? <Head head={progress.head} /> : null}</ScreenTop>

      {isPending ? (
        <CenteredNote>Lädt …</CenteredNote>
      ) : isError ? (
        <LoadError onRetry={() => refetch()} retrying={isFetching} />
      ) : !progress?.hasData ? (
        <EmptyState title="Noch kein Training" action="Zu den Übungen" icon="hantel" href="/">
          Trag dein erstes Training ein, dann siehst du hier, was sich verändert.
        </EmptyState>
      ) : (
        <div className="gt-verlauf__cols">
          <div className="gt-verlauf__col">
            {progress.rows.length ? (
              <section>
                <h2 className="label gt-dim gt-screen__h">Fortschritt</h2>
                <div className="gt-list">
                  {progress.rows.map((r) => (
                    <StatRow key={r.key} label={r.name} value={<LoadNumber kg={r.kg} max={r.max} size="lg" />}>
                      <DeltaChip kind={r.delta.kind}>{r.delta.text}</DeltaChip>
                    </StatRow>
                  ))}
                </div>
              </section>
            ) : null}
            <section>
              <h2 className="label gt-dim gt-screen__h">Trainingstage pro Woche</h2>
              <div className="gt-card">
                <WeekRhythm weeks={progress.weeks} goal={progress.weekGoal} rows={progress.weekRows} />
              </div>
            </section>
            <section>
              <h2 className="label gt-dim gt-screen__h">Anzahl Trainings</h2>
              <div className="gt-list">
                <StatRow label="Diese Woche" value={progress.thisWeek} />
                <StatRow label="Total" value={progress.total} />
                <StatRow label="Wochen in Serie" value={progress.streak} />
              </div>
            </section>
          </div>
          <section className="gt-verlauf__col gt-verlauf__all">
            <h2 className="label gt-dim gt-screen__h">Alle Trainings</h2>
            <div className="gt-list">
              {sessions.slice(0, shown).map((s) => (
                <SessionEntry
                  key={s.id}
                  day={s.day}
                  month={s.month}
                  title={s.title}
                  sets={s.sets}
                  max={s.max}
                  note={s.note || undefined}
                  href={s.href}
                />
              ))}
              {sessions.length > shown ? (
                <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
                  Weitere anzeigen
                </Button>
              ) : null}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/** The biggest gain, large; without one the training days. */
function Head({ head }: { head: ProgressHeadVM }) {
  const number = head.kind === "gain" ? "+" + head.kg : String(head.count);
  // --len lets the big number shrink so «+102.5 kg» still fits at 320px.
  return (
    <p className="gt-gain" style={{ "--len": number.length } as CSSProperties}>
      <span className="title">{head.title}</span>
      {head.kind === "gain" ? (
        <span className="num-xl gt-num">
          +{head.kg}
          <small> kg</small>
        </span>
      ) : (
        <span className="num-xl gt-num">{head.count}</span>
      )}
      <span className="label">{head.since}</span>
    </p>
  );
}
