import { redirect } from "next/navigation";
import { Suspense } from "react";
import { djangoLoginUrl } from "@/lib/django";
import { getDjangoSession } from "@/lib/django-session";
import ExperienceHeader from "./experience-header";
import TrainingCalendar from "./workouts/training-calendar";

async function HomeContent({ searchParams }: PageProps<"/">) {
  const { view } = await searchParams;
  let session;
  try {
    session = await getDjangoSession();
  } catch {
    return <p className="p-6" role="alert">Could not verify your sign-in. Try refreshing.</p>;
  }
  if (!session) redirect(djangoLoginUrl(view === "coach" ? "/?view=coach" : "/").href);
  if (session.person.isAthlete && (!session.person.isCoach || view !== "coach")) {
    redirect("/athlete");
  }
  if (session.person.isCoach) {
    return <TrainingCalendar searchParams={searchParams} experience="coach" />;
  }

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-10">
      <ExperienceHeader active="coach" isCoach={session.person.isCoach} isAthlete={session.person.isAthlete} />
      <h1 className="text-2xl font-semibold">Run Coach</h1>
    </main>
  );
}

export default function Home(props: PageProps<"/">) {
  return <Suspense><HomeContent {...props} /></Suspense>;
}
