import Link from "next/link";
import ExperienceHeader from "../experience-header";
import type { Experience } from "../experience-switch";
import CalendarAthleteFilter, { type AthleteFilter } from "./calendar-athlete-filter";
import { calendarDate, calendarHref, getWorkoutData, workoutHref, workoutTime, type WorkoutSummary } from "./data";

type CalendarWorkout = WorkoutSummary & { athleteName?: string };

type Calendar = {
  isCoach: boolean;
  isAthlete: boolean;
  today: string;
  days: string[];
  firstWeekday: number;
  previousMonth: string | null;
  nextMonth: string | null;
  workouts: CalendarWorkout[];
  athleteFilter?: AthleteFilter;
};

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const monthLink = "inline-flex min-h-11 items-center gap-2 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-zinc-700 dark:hover:bg-zinc-800";
const dayCell = "border-t border-e border-zinc-200 align-top last:border-e-0 dark:border-zinc-800";

function CalendarDay({ day, today, workouts, experience, workoutQuery }: {
  day: string | null;
  today: string;
  workouts: CalendarWorkout[];
  experience: Experience;
  workoutQuery: string;
}) {
  if (!day) return <td className={dayCell} />;

  const isToday = day === today;
  const appearance = day < today
    ? "bg-zinc-50 text-zinc-500 dark:bg-zinc-900/50 dark:text-zinc-400"
    : "";

  return (
    <td className={`${dayCell} ${appearance}`}>
      <div className="min-h-[4.5rem] px-0.5 py-1 sm:min-h-28 sm:px-2 sm:py-1.5">
        <time
          dateTime={day}
          aria-current={isToday ? "date" : undefined}
          className={`mx-auto flex size-7 items-center justify-center rounded-full text-xs font-medium tabular-nums sm:text-sm ${isToday ? "bg-blue-700 text-white" : ""}`}
        >
          {Number(day.slice(-2))}
        </time>
        {workouts.filter((workout) => workout.date === day).map((workout) => {
          const when = workoutTime(workout);
          return (
            <Link
              key={workout.id}
              href={workoutHref(experience, workout.id) + workoutQuery}
              className="mt-1 block min-h-8 border-s-2 border-blue-500 px-1 py-1 text-xs text-blue-950 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-500 sm:px-2 dark:border-blue-400 dark:text-blue-100 dark:hover:bg-blue-950"
            >
              <span className="block truncate font-semibold">{workout.workoutType} · {workout.sport}</span>
              {workout.athleteName && <span className="block truncate">{workout.athleteName}</span>}
              {when && <span className="block truncate">{when}</span>}
              {workout.distance !== null && (
                <span className="hidden truncate lg:block">{workout.distance} {workout.distanceUnit}</span>
              )}
            </Link>
          );
        })}
      </div>
    </td>
  );
}

export default async function TrainingCalendar({ searchParams, experience }: {
  searchParams: PageProps<"/athlete">["searchParams"];
  experience: Experience;
}) {
  const { month, week, athlete } = await searchParams;
  const params = new URLSearchParams();
  if (typeof month === "string") params.set("month", month);
  else if (typeof week === "string") params.set("week", week);
  if (experience === "coach" && typeof athlete === "string" && athlete) params.set("athlete", athlete);
  const query = params.size ? `?${params}` : "";
  const apiPath = experience === "coach" ? "/api/workouts/calendar/" : "/api/athlete/calendar/";
  const calendar = await getWorkoutData<Calendar>(apiPath + query, calendarHref(experience, params));
  if (!calendar) {
    return <p className="p-6" role="alert">Could not load your calendar. Try refreshing.</p>;
  }

  const { days, today, workouts, firstWeekday, previousMonth, nextMonth, athleteFilter } = calendar;
  const selectedAthlete = athleteFilter?.selectedAthleteId;
  const athleteParams = new URLSearchParams();
  if (selectedAthlete) athleteParams.set("athlete", selectedAthlete);
  const workoutQuery = athleteParams.size ? `?${athleteParams}` : "";
  const monthName = monthLabel.format(calendarDate(days[0]));
  const weeks = Array.from({ length: Math.ceil((firstWeekday + days.length) / 7) }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, weekday) => days[weekIndex * 7 + weekday - firstWeekday] ?? null),
  );

  function monthHref(target: string) {
    const query = new URLSearchParams(athleteParams);
    query.set("month", target);
    return calendarHref(experience, query);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <ExperienceHeader active={experience} isCoach={calendar.isCoach} isAthlete={calendar.isAthlete} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Training calendar</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{monthName}</p>
        </div>
        <nav aria-label="Calendar controls" className="flex flex-wrap gap-2">
          {previousMonth && (
            <Link className={monthLink} href={monthHref(previousMonth)} aria-label="Previous month">
              <span aria-hidden="true">‹</span> Previous
            </Link>
          )}
          {nextMonth && (
            <Link className={monthLink} href={monthHref(nextMonth)} aria-label="Next month">
              Next <span aria-hidden="true">›</span>
            </Link>
          )}
          {experience === "coach" && (
            <Link href="/workouts/new" className="inline-flex min-h-11 items-center rounded-md bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-blue-500">
              Add Workout
            </Link>
          )}
        </nav>
      </div>

      {athleteFilter && <CalendarAthleteFilter {...athleteFilter} month={days[0].slice(0, 7)} />}

      {workouts.length === 0 && (
        <p className="mt-5 text-sm text-zinc-600 dark:text-zinc-300">
          {selectedAthlete ? "No upcoming workouts for this athlete this month." : "No upcoming workouts this month."}
        </p>
      )}

      <div className="mt-5">
        <table className="w-full table-fixed border-separate border-spacing-0 border-b border-zinc-200 text-left dark:border-zinc-800">
          <caption className="sr-only">{monthName} training calendar</caption>
          <thead>
            <tr>
              {weekdays.map((weekday) => (
                <th key={weekday} scope="col" className="px-1 pb-2 text-center text-xs font-medium text-zinc-600 sm:px-2 sm:pb-3 dark:text-zinc-300">
                  <span className="sr-only">{weekday}</span>
                  <span aria-hidden="true" className="md:hidden">{weekday.slice(0, 3)}</span>
                  <span aria-hidden="true" className="hidden md:inline">{weekday}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((weekDays, weekIndex) => (
              <tr key={weekIndex}>
                {weekDays.map((day, weekday) => (
                  <CalendarDay
                    key={weekday}
                    day={day}
                    today={today}
                    workouts={workouts}
                    experience={experience}
                    workoutQuery={workoutQuery}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

