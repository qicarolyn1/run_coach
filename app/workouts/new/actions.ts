"use server";

import { getDjangoSession, postDjangoForPerson } from "@/lib/django-session";

export async function saveWorkout(
  formData: FormData,
): Promise<{ ok: true; id: number } | { ok: false; message: string }> {
  const unavailable = {
    ok: false as const,
    message: "Couldn't save the workout. Check that Django is running and try again.",
  };

  try {
    const session = await getDjangoSession();
    if (!session) return { ok: false, message: "Sign in again to save this workout." };
    if (!session.person.isCoach) return { ok: false, message: "Only coaches can assign workouts." };
    const response = await postDjangoForPerson("/api/workouts/", session, Object.fromEntries(formData));

    if (
      [400, 401, 403].includes(response.status) &&
      response.headers.get("content-type")?.includes("application/json")
    ) {
      const { error, errors } = (await response.json()) as {
        error?: string;
        errors?: string[];
      };
      return {
        ok: false,
        message: errors?.join(" ") ?? error ?? "Check the workout fields and try again.",
      };
    }

    if (response.status !== 201) return unavailable;

    const { id } = (await response.json()) as { id: number };
    return { ok: true, id };
  } catch {
    return unavailable;
  }
}
