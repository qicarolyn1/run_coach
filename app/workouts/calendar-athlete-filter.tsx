"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

export type AthleteFilter = {
  athletes: { id: string; name: string }[];
  selectedAthleteId: string;
};

export default function CalendarAthleteFilter({ athletes, selectedAthleteId, month }: AthleteFilter & { month: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(selectedAthleteId);

  function selectAthlete(id: string) {
    const params = new URLSearchParams({ view: "coach", month });
    if (id) params.set("athlete", id);

    startTransition(() => {
      setSelected(id);
      router.push(`/?${params}`, { scroll: false });
    });
  }

  return (
    <label className="mt-5 flex w-full max-w-xs flex-col gap-1.5 text-sm font-medium">
      Athlete
      <select
        className="w-full rounded-md border border-zinc-300 bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-zinc-700"
        value={selected}
        onChange={(event) => selectAthlete(event.currentTarget.value)}
      >
        <option value="">All athletes</option>
        {athletes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}
