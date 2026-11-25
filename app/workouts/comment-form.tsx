"use client";

import { useState, type FormEvent } from "react";
import { saveWorkoutComment } from "./comment-actions";

export default function CommentForm({ workoutId, initialComment }: { workoutId: string; initialComment: string }) {
  const [comment, setComment] = useState(initialComment);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof saveWorkoutComment>> | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setResult(null);
    try {
      setResult(await saveWorkoutComment(workoutId, comment));
    } catch {
      setResult({ ok: false, message: "Could not save the comment. Try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800" onSubmit={handleSubmit}>
      <label htmlFor="workout-comment" className="text-lg font-semibold">Comment</label>
      <textarea
        id="workout-comment"
        name="comment"
        rows={4}
        value={comment}
        readOnly={saving}
        onChange={(event) => {
          setComment(event.target.value);
          setResult(null);
        }}
        className="mt-2 block w-full rounded-md border border-zinc-400 bg-background px-3 py-2 dark:border-zinc-600"
      />
      <button
        type="submit"
        disabled={saving}
        className="mt-3 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save comment"}
      </button>
      {result && (
        <p role={result.ok ? "status" : "alert"} className={`mt-2 text-sm ${result.ok ? "" : "text-red-700 dark:text-red-400"}`}>
          {result.message}
        </p>
      )}
    </form>
  );
}
