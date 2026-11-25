import { Suspense } from "react";
import WorkoutDetailPage from "../workout-detail-page";

export default function CoachWorkoutPage({ params, searchParams }: PageProps<"/workouts/[id]">) {
  return <Suspense><WorkoutDetailPage params={params} searchParams={searchParams} experience="coach" /></Suspense>;
}
