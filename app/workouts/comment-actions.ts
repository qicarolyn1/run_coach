"use server";

import { getDjangoSession, postDjangoForPerson } from "@/lib/django-session";

export async function saveWorkoutComment(workoutId: string, comment: string) {
  const unavailable = { ok: false, message: "Could not save the comment. Try again." };
  if (typeof workoutId !== "string" || !/^[0-9]{1,19}$/.test(workoutId) || typeof comment !== "string") {
    return unavailable;
  }

  try {
    const session = await getDjangoSession();
    if (!session) return { ok: false, message: "Sign in again to save your comment." };
    if (!session.person.isAthlete) return { ok: false, message: "Only the assigned athlete can save a comment." };

    const response = await postDjangoForPerson(`/api/athlete/workouts/${workoutId}/comment/`, session, { comment });
    if (response.status === 404) return { ok: false, message: "Workout not found." };
    if (response.status !== 204) return unavailable;

    return { ok: true, message: comment ? "Comment saved." : "Comment cleared." };
  } catch {
    return unavailable;
  }
}
