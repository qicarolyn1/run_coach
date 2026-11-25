"use client";

import { useRouter } from "next/navigation";

const experiences = [
  { id: "coach", label: "Coach", path: "/?view=coach" },
  { id: "athlete", label: "Athlete", path: "/athlete" },
] as const;

export type Experience = (typeof experiences)[number]["id"];

export default function ExperienceSwitch({ active }: { active: Experience }) {
  const router = useRouter();

  return (
    <fieldset className="flex gap-1 rounded-lg border border-zinc-400 p-1 dark:border-zinc-600">
      <legend className="sr-only">Experience</legend>
      {experiences.map(({ id, label, path }) => (
        <label key={id} className="relative cursor-pointer">
          <input
            type="radio"
            name="experience"
            value={id}
            checked={active === id}
            onChange={() => router.push(path)}
            className="peer sr-only"
          />
          <span className="block rounded-md px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 peer-checked:bg-blue-700 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-500 dark:hover:bg-zinc-800 dark:peer-checked:bg-blue-700">
            {label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
