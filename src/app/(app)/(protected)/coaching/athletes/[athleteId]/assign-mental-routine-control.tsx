"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { assignMentalRoutineToAthlete } from "@/app/(app)/(protected)/mental-training/actions";
import { MENTAL_ROUTINES, type MentalRoutineKey } from "@/lib/mental-training/routines";
import { fieldClass } from "@/lib/form-styles";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

// Mirrors AssignToAthleteButton's own closed-button -> picker+Go/Cancel
// shape (see the programs/[programId] route), just at routine granularity
// and calling the server action directly instead of navigating -- a
// routine has nothing further to configure, unlike a program, which
// hands off into the full AssignProgramForm.
export function AssignMentalRoutineControl({ athleteId }: { athleteId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [routineKey, setRoutineKey] = useState<MentalRoutineKey>(MENTAL_ROUTINES[0].key);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        Assign a routine
      </Button>
    );
  }

  async function handleGo() {
    setError(null);
    setIsPending(true);
    const result = await assignMentalRoutineToAthlete(athleteId, routineKey);
    setIsPending(false);
    if (result.error) return setError(result.error);
    setOpen(false);
    router.refresh();
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <select
          value={routineKey}
          onChange={(e) => setRoutineKey(e.target.value as MentalRoutineKey)}
          className={`${fieldClass} max-w-[16rem]`}
          aria-label="Choose routine"
        >
          {MENTAL_ROUTINES.map((routine) => (
            <option key={routine.key} value={routine.key}>
              {routine.name}
            </option>
          ))}
        </select>
        <Button type="button" size="sm" disabled={isPending} onClick={handleGo}>
          {isPending ? "Assigning…" : "Go"}
        </Button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
        >
          Cancel
        </button>
      </div>
      {error ? (
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      ) : null}
    </div>
  );
}
