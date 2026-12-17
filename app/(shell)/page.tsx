"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, IconButton, TextField } from "@/components/gt/controls";
import { Avatar } from "@/components/gt/avatar";
import { EmptyState, ScreenTop } from "@/components/gt/shell";
import { ExerciseCard } from "@/components/gt/training";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useGymData } from "@/lib/data/hooks";
import { activeExercises, vmAvatar, vmGroups } from "@/lib/domain/selectors";

export default function ExercisesPage() {
  const router = useRouter();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const [search, setSearch] = useState("");

  const groups = useMemo(() => (data ? vmGroups(data, search) : []), [data, search]);
  const hasExercises = !!data && activeExercises(data).length > 0;
  const archivedCount = data ? data.exercises.length - activeExercises(data).length : 0;
  const avatar = data ? vmAvatar(data.profile).key : null;

  return (
    <div className="gt-screen">
      <ScreenTop
        eyebrow={data?.profile.name ? `Hoi ${data.profile.name}` : "Hoi"}
        avatar={avatar ? <Avatar motif={avatar} size={48} /> : undefined}
        title="Übungen"
        action={<IconButton icon="plus" label="Neue Übung" tone="fill" href="/uebung/neu" />}
      >
        {hasExercises ? (
          <TextField
            label="Übung suchen"
            className="gt-field--search"
            icon="suche"
            placeholder="Übung suchen"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        ) : null}
      </ScreenTop>

      {isPending ? (
        <CenteredNote>Lädt …</CenteredNote>
      ) : isError ? (
        <LoadError onRetry={() => refetch()} retrying={isFetching} />
      ) : !hasExercises ? (
        <EmptyState
          title="Noch keine Übungen"
          action="Erste Übung anlegen"
          onAction={() => router.push("/uebung/neu")}
        >
          Leg die Geräte an, die du heute brauchst. Auch Übungen ohne Gerät gehen.
        </EmptyState>
      ) : groups.length === 0 ? (
        <CenteredNote>Keine Übung heisst so.</CenteredNote>
      ) : (
        groups.map((g) => (
          <section key={g.name}>
            <h2 className="label gt-dim gt-screen__h">{g.name}</h2>
            <div className="gt-list">
              {g.items.map(({ id, ...card }) => (
                <ExerciseCard key={id} {...card} href={`/uebung/${id}`} />
              ))}
            </div>
          </section>
        ))
      )}

      {archivedCount ? (
        <Button variant="ghost" icon="archiv" href="/archiv">
          {`Archiv, ${archivedCount} ${archivedCount === 1 ? "Übung" : "Übungen"}`}
        </Button>
      ) : null}
    </div>
  );
}
