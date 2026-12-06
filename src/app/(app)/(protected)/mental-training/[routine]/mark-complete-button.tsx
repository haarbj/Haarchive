"use client";

import { useState, useTransition } from "react";

import { completeMentalRoutine } from "../actions";
import { PracticeReflectionPrompt } from "./practice-reflection-prompt";
import { useViewAsReadOnly, VIEW_AS_COMPLETION_DISABLED_NOTE } from "../view-as-context";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

// The manual fallback, not the only way to practice a routine --
// completeMentalRoutine is a plain, reusable action, and a routine with
// a trackable action (ArtifactSaveForm, for the three skills with a
// saveable artifact) calls it from that action's own save handler
// instead of requiring this click too. This component only renders at
// all for a routine with hasTrackableAction false (see the detail
// page), since those have no other way to record a practice.
export function MarkCompleteButton({ routineKey, alreadyPracticedToday }: { routineKey: string; alreadyPracticedToday: boolean }) {
  const viewAsReadOnly = useViewAsReadOnly();
  const [isPending, startTransition] = useTransition();
  const [practiced, setPracticed] = useState(alreadyPracticedToday);
  const [error, setError] = useState<string | null>(null);
  const [practiceEventId, setPracticeEventId] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await completeMentalRoutine(routineKey);
      if (result.error) {
        setError(result.error);
        return;
      }
      setPracticed(true);
      setPracticeEventId(result.practiceEventId ?? null);
    });
  }

  if (practiced) {
    return (
      <div>
        <p className="text-sm font-semibold text-accent-success">Practiced today.</p>
        {practiceEventId ? <PracticeReflectionPrompt practiceEventId={practiceEventId} /> : null}
      </div>
    );
  }

  return (
    <div>
      <Button onClick={handleClick} disabled={isPending || viewAsReadOnly}>
        {isPending ? "Saving…" : "Mark practiced"}
      </Button>
      {viewAsReadOnly ? <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{VIEW_AS_COMPLETION_DISABLED_NOTE}</p> : null}
      {error ? (
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      ) : null}
    </div>
  );
}
