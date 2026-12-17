"use client";

import Link from "next/link";
import { useMemo } from "react";
import { WeekBars } from "@/components/ui/charts";
import { DateBadge, DeltaChip, StatTile } from "@/components/ui/chips";
import { ChevronRightIcon } from "@/components/ui/icons";
import { Card, SectionLabel } from "@/components/ui/primitives";
import { CenteredNote, EmptyState, LoadError } from "@/components/ui/states";
import { useGymData } from "@/lib/data/hooks";
import { vmProgress, vmRecent } from "@/lib/domain/selectors";

export default function VerlaufPage() {
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const progress = useMemo(() => (data ? vmProgress(data) : null), [data]);
  const recent = useMemo(() => (data ? vmRecent(data) : []), [data]);

  return (
    <div className="animate-in mx-auto max-w-[480px] px-[22px] pt-[env(safe-area-inset-top)]">
      <header className="pt-3.5 pb-3">
        <h1 className="fs-30 font-extrabold tracking-[-0.8px] text-ink">Verlauf</h1>
        <div className="mt-0.5 fs-13 text-ink-2">Dein Fortschritt und deine Konsequenz.</div>
      </header>

      {isPending ? (
        <CenteredNote>Lädt …</CenteredNote>
      ) : isError ? (
        <LoadError onRetry={() => refetch()} retrying={isFetching} />
      ) : !progress?.hasData ? (
        <EmptyState
          title="Noch keine Trainings"
          hint="Sobald du ein Training einträgst, erscheinen hier Statistiken und Fortschritt."
        />
      ) : (
        <>
          <div className="flex gap-2.5">
            <StatTile value={progress.thisWeek} label="Diese Woche" />
            <StatTile value={progress.streak} label="Wochen-Serie 🔥" />
            <StatTile value={progress.total} label="Trainings total" />
          </div>

          <section className="mt-6">
            <div className="mb-2 flex items-baseline justify-between">
              <SectionLabel>Konsequenz</SectionLabel>
              <span className="fs-12 text-ink-2">Ziel {progress.weekGoal}× / Woche</span>
            </div>
            <Card className="px-4 py-4">
              <WeekBars weeks={progress.weeks} />
            </Card>
          </section>

          {progress.exercises.length ? (
            <section className="mt-6">
              <SectionLabel className="mb-2">Fortschritt</SectionLabel>
              <div className="flex flex-col gap-2.5">
                {progress.exercises.map((ex) => (
                  <Card key={ex.name} className="flex items-center justify-between px-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate fs-15 font-bold text-ink">{ex.name}</div>
                      <div className="fs-12.5 text-ink-2">
                        Best <span className="font-mono font-semibold text-ink">{ex.best} kg</span> · {ex.sub}
                      </div>
                    </div>
                    <DeltaChip kind={ex.deltaKind} text={ex.deltaText} />
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-6">
            <SectionLabel className="mb-2">Alle Trainings</SectionLabel>
            <div className="flex flex-col gap-2.5">
              {recent.map((r) => (
                <Link
                  key={r.id}
                  href={`/uebung/${encodeURIComponent(r.exerciseId)}/training/${encodeURIComponent(r.entryId)}`}
                  className="block"
                >
                  <Card className="flex items-center gap-3 px-3 py-2.5">
                    <DateBadge day={r.day} mon={r.mon} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate fs-15 font-bold text-ink">{r.exercise}</div>
                      <div className="fs-12.5 text-ink-2">{r.setText}</div>
                    </div>
                    <span className="font-mono fs-14 font-bold text-ink">{r.topWeight} kg</span>
                    <ChevronRightIcon size={15} className="-ml-1 shrink-0 text-muted" />
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
