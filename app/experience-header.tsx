import { djangoPublicUrl } from "@/lib/django";
import ExperienceSwitch, { type Experience } from "./experience-switch";
import PageMenu, { type PageLink } from "./page-menu";

export default function ExperienceHeader({
  active,
  isCoach,
  isAthlete,
}: {
  active: Experience;
  isCoach: boolean;
  isAthlete: boolean;
}) {
  const accountUrl = new URL("/account/", djangoPublicUrl).href;
  const links: PageLink[] = [];
  if (isCoach) {
    links.push(
      { href: "/?view=coach", label: "Coach dashboard" },
      { href: "/workouts/new", label: "Add Workout" },
    );
  }
  if (isAthlete) links.push({ href: "/athlete", label: "Training Calendar" });
  links.push({ href: accountUrl, label: "Account", external: true });

  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
      {isCoach && isAthlete && <ExperienceSwitch active={active} />}
      <div className="ml-auto flex items-center gap-2">
        <a href={accountUrl} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800">
          Account
        </a>
        <PageMenu links={links} />
      </div>
    </header>
  );
}
