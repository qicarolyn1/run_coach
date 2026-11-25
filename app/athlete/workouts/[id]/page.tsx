import { Suspense } from "react";
import WorkoutDetailPage from "../../../workouts/workout-detail-page";

export default function AthleteWorkoutPage({ params }: PageProps<"/athlete/workouts/[id]">) {
  return <Suspense><WorkoutDetailPage params={params} experience="athlete" /></Suspense>;
}
