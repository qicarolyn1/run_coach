import Link from "next/link";
import { notFound } from "next/navigation";
import ExperienceHeader from "../experience-header";
import type { Experience } from "../experience-switch";
import CommentForm from "./comment-form";
import { calendarHref, getWorkoutData, workoutHref, type WorkoutDetail } from "./data";
import WorkoutDetails from "./workout-details";

type WorkoutResponse = {
  isCoach: boolean;
  isAthlete: boolean;
  googleCalendarUrl?: string | null;
  workout: WorkoutDetail & ({ coachName: string } | { athleteName: string });
};

export default async function WorkoutDetailPage({ params, searchParams, experience }: {
  params: Promise<{ id: string }>;
  searchParams?: PageProps<"/workouts/[id]">["searchParams"];
  experience: Experience;
}) {
  const { id } = await params;
  if (!/^[0-9]{1,19}$/.test(id)) notFound();

  const path = workoutHref(experience, id);
  const athlete = (await searchParams)?.athlete;
  const calendarParams = new URLSearchParams();
  if (experience === "coach" && typeof athlete === "string" && /^[0-9]{1,19}$/.test(athlete)) {
    calendarParams.set("athlete", athlete);
  }
  const returnPath = calendarParams.size ? `${path}?${calendarParams}` : path;
  const data = await getWorkoutData<WorkoutResponse>(`/api${path}/`, returnPath);
  if (!data) return <p className="p-6" role="alert">Could not load this workout. Try refreshing.</p>;

  const { workout, isCoach, isAthlete, googleCalendarUrl } = data;
  const participant = "coachName" in workout
    ? { label: "Coach", name: workout.coachName }
    : { label: "Athlete", name: workout.athleteName };
  calendarParams.set("month", workout.date.slice(0, 7));

  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <ExperienceHeader active={experience} isCoach={isCoach} isAthlete={isAthlete} />
      <nav aria-label="Workout navigation" className="flex flex-wrap gap-4 text-sm font-medium">
        <Link href={calendarHref(experience, calendarParams)} className="underline">Back to calendar</Link>
        {experience === "coach" && <Link href="/workouts/new" className="underline">Add another workout</Link>}
      </nav>
      <WorkoutDetails workout={workout} participant={participant} />
      {experience === "athlete" && googleCalendarUrl && (
        <a
          href={googleCalendarUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex min-h-11 items-center rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Add to Google Calendar
        </a>
      )}
      {experience === "athlete" ? (
        <CommentForm key={workout.id} workoutId={workout.id} initialComment={workout.comment} />
      ) : (
        <section className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800" aria-labelledby="athlete-comment">
          <h2 id="athlete-comment" className="text-lg font-semibold">Athlete comment</h2>
          <p className="mt-2 whitespace-pre-wrap break-words">{workout.comment || "No comment yet."}</p>
        </section>
      )}
    </main>
  );
}
