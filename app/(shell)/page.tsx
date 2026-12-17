"use client";

// Route /: the list itself comes from app/(shell)/layout.tsx. This page is the
// right column next to it, which only shows from 1080px: the first exercise,
// as in Bild 08, so the screen never opens on an empty half.

import { ExerciseDetail } from "@/components/exercise/exercise-detail";
import { useGymData } from "@/lib/data/hooks";
import { firstListedId } from "@/lib/domain/selectors";

export default function HomePreview() {
  const { data } = useGymData();
  const first = data ? firstListedId(data) : null;
  return first ? <ExerciseDetail key={first} id={first} /> : null;
}
