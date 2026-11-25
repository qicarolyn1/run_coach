import { calendarDate, workoutTime, type WorkoutDetail } from "./data";

const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" });

function formatDuration(seconds: number, showHours = false) {
  const minutes = Math.floor(seconds / 60);
  const parts = showHours ? [Math.floor(minutes / 60), minutes % 60] : [minutes];
  return [...parts, seconds % 60].map((part) => String(part).padStart(2, "0")).join(":");
}

export default function WorkoutDetails({
  workout,
  participant,
}: {
  workout: WorkoutDetail;
  participant: { label: string; name: string };
}) {
  const measurements = [
    { label: participant.label, value: participant.name },
    { label: "Start time", value: workoutTime(workout) },
    { label: "Distance", value: workout.distance === null ? null : `${workout.distance} ${workout.distanceUnit}` },
    { label: "Total time", value: workout.totalTimeSeconds === null ? null : formatDuration(workout.totalTimeSeconds, true) },
    { label: "Pace", value: workout.paceSeconds === null ? null : `${formatDuration(workout.paceSeconds)} min/${workout.paceUnit}` },
  ];

  return (
    <>
      <h1 className="mt-4 text-2xl font-semibold">{workout.workoutType} · {workout.sport}</h1>
      <time dateTime={workout.date} className="mt-1 block text-sm text-zinc-600 dark:text-zinc-300">
        {fullDate.format(calendarDate(workout.date))}
      </time>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        {measurements.filter(({ value }) => value !== null).map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-zinc-600 dark:text-zinc-300">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      {workout.details && (
        <section className="mt-6" aria-labelledby="workout-instructions">
          <h2 id="workout-instructions" className="text-lg font-semibold">Instructions</h2>
          <p className="mt-2 whitespace-pre-wrap break-words">{workout.details}</p>
        </section>
      )}
    </>
  );
}
