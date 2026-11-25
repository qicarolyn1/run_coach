import { notFound, redirect } from "next/navigation";
import { djangoLoginUrl } from "@/lib/django";
import { fetchDjangoForPerson } from "@/lib/django-session";
import type { Experience } from "../experience-switch";

export type WorkoutSummary = {
  id: string;
  date: string;
  sport: string;
  workoutType: string;
  startTime: string | null;
  timePeriod: string | null;
  distance: string | null;
  distanceUnit: string;
};

export type WorkoutDetail = WorkoutSummary & {
  totalTimeSeconds: number | null;
  paceSeconds: number | null;
  paceUnit: string;
  details: string;
  comment: string;
};

export async function getWorkoutData<T>(apiPath: string, returnPath: string): Promise<T | null> {
  let result;
  try {
    result = await fetchDjangoForPerson(apiPath);
  } catch {
    return null;
  }
  if (!result || result.response.status === 401) redirect(djangoLoginUrl(returnPath).href);

  const { response } = result;
  if (response.status === 403) redirect("/");
  if (response.status === 404) notFound();
  return response.ok ? await response.json() as T : null;
}

export function calendarHref(experience: Experience, params = new URLSearchParams()) {
  const query = new URLSearchParams(params);
  if (experience === "coach") query.set("view", "coach");
  const path = experience === "coach" ? "/" : "/athlete";
  return query.size ? `${path}?${query}` : path;
}

export function workoutHref(experience: Experience, id: string) {
  return experience === "coach" ? `/workouts/${id}` : `/athlete/workouts/${id}`;
}

export function calendarDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

export function workoutTime({ startTime, timePeriod }: WorkoutSummary) {
  if (!startTime) return timePeriod;

  const [hours, minutes] = startTime.split(":");
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}
