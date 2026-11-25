"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Sport } from "@/lib/sports";
import { saveWorkout } from "./actions";

const fieldClass =
  "mt-1 block w-full rounded-md border border-zinc-400 bg-background px-3 py-2";
const requiredMarkClass = "text-red-700 dark:text-red-400";

const sportIcons = new Map([
  ["weight_lifting", "/sports/weight-lifting.png"],
  ["running", "/sports/running.png"],
  ["swimming", "/sports/swimming.png"],
  ["biking", "/sports/biking.png"],
]);

export type WorkoutOptions = {
  athletes: { id: string; first_name: string; last_name: string }[];
  sports: Sport[];
  workoutTypes: { type: string; label: string }[];
  distanceUnits: { type: string; label: string; pace_label: string }[];
  defaultDistanceUnit: string;
};

export default function WorkoutForm({
  athletes,
  sports,
  workoutTypes,
  distanceUnits,
  defaultDistanceUnit,
}: WorkoutOptions) {
  const router = useRouter();
  const initialUnit =
    distanceUnits.find((unit) => unit.type === defaultDistanceUnit) ?? distanceUnits[0];
  const [distanceUnit, setDistanceUnit] = useState(initialUnit?.type ?? "");
  const [distanceInvalid, setDistanceInvalid] = useState(false);
  const paceUnit = distanceUnits.find((unit) => unit.type === distanceUnit)?.pace_label;
  const [startTime, setStartTime] = useState("");
  const [timePeriod, setTimePeriod] = useState("");
  const timeConflict = startTime !== "" && timePeriod !== "";
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || timeConflict) return;

    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError(null);

    try {
      const response = await saveWorkout(data);
      if (response.ok) {
        router.replace(`/workouts/${response.id}`);
        return;
      }
      setError(response.message);
    } catch {
      setError("Couldn't reach the app. Try again.");
    }
    setSaving(false);
  }

  return (
    <form className="mt-6" onSubmit={handleSubmit}>
      <fieldset className="grid gap-4" disabled={saving}>
        <label>
          Athlete <span aria-hidden="true" className={requiredMarkClass}>*</span>
          <select name="athlete" className={fieldClass} defaultValue="" required>
            <option value="" disabled>Select an athlete</option>
            {athletes.map(({ id, first_name, last_name }) => (
              <option key={id} value={id}>{first_name} {last_name}</option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend>
            Sport <span aria-hidden="true" className={requiredMarkClass}>*</span>
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {sports.map(({ type, label }) => {
              const icon = sportIcons.get(type);

              return (
                <label key={type} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name="sport_type"
                    value={type}
                    className="peer sr-only"
                    required
                  />
                  <span className="flex h-full min-h-24 flex-col items-center justify-center gap-1 rounded-md border border-zinc-400 bg-white p-2 text-center text-sm text-zinc-900 hover:bg-zinc-100 peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:ring-1 peer-checked:ring-blue-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:peer-checked:border-blue-400 dark:peer-checked:bg-blue-950 dark:peer-checked:ring-blue-400 dark:peer-focus-visible:outline-blue-400">
                    {/* The artwork is centered above the bottom 14% credit strip. */}
                    {icon && (
                      <Image
                        src={icon}
                        alt=""
                        width={48}
                        height={48}
                        className="size-12 translate-y-[7%] object-contain brightness-0 [clip-path:inset(0_0_14%)] dark:invert"
                      />
                    )}
                    {label}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <label>
          Workout type <span aria-hidden="true" className={requiredMarkClass}>*</span>
          <select
            name="workout_type"
            className={fieldClass}
            defaultValue=""
            required
          >
            <option value="" disabled>
              Select a workout type
            </option>
            {workoutTypes.map(({ type, label }) => (
              <option key={type} value={type}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <label>
            Date <span aria-hidden="true" className={requiredMarkClass}>*</span>
            <input
              name="date"
              type="date"
              className={`${fieldClass} dark:scheme-dark`}
              required
            />
          </label>

          <label>
            Start time
            <input
              name="start_time"
              type="time"
              className={`${fieldClass} dark:scheme-dark`}
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              aria-invalid={timeConflict}
              aria-describedby={timeConflict ? "time-conflict" : undefined}
            />
          </label>

          <label>
            AM or PM
            <select
              name="time_period"
              className={fieldClass}
              value={timePeriod}
              onChange={(event) => setTimePeriod(event.target.value)}
              aria-invalid={timeConflict}
              aria-describedby={timeConflict ? "time-conflict" : undefined}
            >
              <option value="" aria-label="No AM or PM selected" />
              <option value="am">AM</option>
              <option value="pm">PM</option>
            </select>
          </label>

          {timeConflict && (
            <p
              id="time-conflict"
              role="alert"
              className="text-sm text-red-700 sm:col-span-2 sm:col-start-2 dark:text-red-400"
            >
              only pick one
            </p>
          )}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div>
            <label htmlFor="distance">Distance</label>
            <input
              id="distance"
              name="distance"
              type="text"
              inputMode="decimal"
              pattern="[0-9]+|[0-9]*[.,][0-9]{1,2}"
              onFocus={() => setDistanceInvalid(false)}
              onBlur={(event) => setDistanceInvalid(!event.currentTarget.validity.valid)}
              aria-invalid={distanceInvalid}
              aria-describedby={distanceInvalid ? "distance-format" : undefined}
              className={`${fieldClass} aria-[invalid=true]:border-red-600 dark:aria-[invalid=true]:border-red-400`}
            />
            {distanceInvalid && (
              <p
                id="distance-format"
                role="alert"
                className="mt-1 text-sm text-red-700 dark:text-red-400"
              >
                Enter a distance of 0 or more with up to two decimal places.
              </p>
            )}
          </div>

          <label>
            Unit
            <select
              name="distance_unit"
              className={fieldClass}
              value={distanceUnit}
              onChange={(event) => setDistanceUnit(event.target.value)}
              required
            >
              {distanceUnits.map(({ type, label }) => (
                <option key={type} value={type}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Total time
          <input name="total_time" placeholder="HH:MM:SS" className={fieldClass} />
        </label>

        <label>
          Pace{paceUnit && ` (min/${paceUnit})`}
          <input name="pace" placeholder="MM:SS" className={fieldClass} />
        </label>

        <label>
          Details
          <textarea name="details" rows={4} className={fieldClass} />
        </label>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="rounded-md border border-zinc-400 px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={timeConflict || saving}
            className="rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="mt-3 text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
