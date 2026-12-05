"use client";

import { useState, useTransition } from "react";

import { completeMentalRoutine } from "../actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

// The manual fallback, not the only way to complete a routine --
// completeMentalRoutine is a plain, reusable action, and a future
// routine with a trackable action (a saved field, a finished video)
// should call it from that action's own save/finish handler instead of
// requiring this click too. Both current routines have no such action
// yet, so this is the only trigger that exists today.
export function MarkCompleteButton({ routineKey, alreadyDoneToday }: { routineKey: string; alreadyDoneToday: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [done, setDone] = useState(alreadyDoneToday);
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await completeMentalRoutine(routineKey);
      if (result.error) {
        setError(result.error);
        return;
      }
      setDone(true);
    });
  }

  if (done) {
    return <p className="text-sm font-semibold text-accent-success">Done for today.</p>;
  }

  return (
    <div>
      <Button onClick={handleClick} disabled={isPending}>
        {isPending ? "Marking done…" : "Mark complete"}
      </Button>
      {error ? (
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      ) : null}
    </div>
  );
}
