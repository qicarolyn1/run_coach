import { redirect } from "next/navigation";
import { Suspense } from "react";
import { djangoLoginUrl, djangoPublicUrl } from "@/lib/django";
import { fetchDjangoForPerson } from "@/lib/django-session";
import ExperienceHeader from "../../experience-header";
import WorkoutForm, { type WorkoutOptions } from "./workout-form";

const accountUrl = new URL("/account/", djangoPublicUrl).href;
const workoutLoginUrl = djangoLoginUrl("/workouts/new").href;

async function WorkoutFormLoader() {
  let result;
  try {
    result = await fetchDjangoForPerson("/api/workout-options/");
  } catch {
    return <p className="p-6" role="alert">Could not load workout options. Try refreshing.</p>;
  }
  if (!result) redirect(workoutLoginUrl);
  const { response } = result;
  if (response.status === 401) redirect(workoutLoginUrl);
  if (response.status === 403) {
    return <p className="p-6" role="alert">Only coaches can assign workouts.</p>;
  }
  if (!response.ok) {
    return <p className="p-6" role="alert">Could not load workout options. Try refreshing.</p>;
  }
  const { isAthlete, ...options } = (await response.json()) as WorkoutOptions & { isAthlete: boolean };
  return (
    <main className="mx-auto w-full max-w-lg px-6 py-10">
      <ExperienceHeader active="coach" isCoach isAthlete={isAthlete} />
      <h1 className="text-2xl font-semibold">Add Workout</h1>
      {options.athletes.length > 0 ? (
        <WorkoutForm {...options} />
      ) : (
        <p className="mt-6">
          Connect with an athlete from your <a href={accountUrl} className="underline">account</a> to assign a workout.
        </p>
      )}
    </main>
  );
}

export default function NewWorkoutPage() {
  return <Suspense><WorkoutFormLoader /></Suspense>;
}
