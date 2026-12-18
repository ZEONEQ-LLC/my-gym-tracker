"use client";

import { useParams } from "next/navigation";
import { ExerciseDetail } from "@/components/exercise/exercise-detail";

export default function ExerciseDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <ExerciseDetail key={id} id={id} />;
}
