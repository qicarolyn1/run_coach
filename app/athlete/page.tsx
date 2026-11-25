import { Suspense } from "react";
import TrainingCalendar from "../workouts/training-calendar";

export default function AthletePage({ searchParams }: PageProps<"/athlete">) {
  return <Suspense><TrainingCalendar searchParams={searchParams} experience="athlete" /></Suspense>;
}
