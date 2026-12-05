"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { assignMentalRoutineToAthlete } from "@/app/(app)/(protected)/mental-training/actions";
import { MENTAL_ROUTINES, type MentalRoutineKey } from "@/lib/mental-training/routines";
import { fieldClass, labelClass } from "@/lib/form-styles";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

// Mirrors AssignToAthleteButton's own closed-button -> picker+Go/Cancel
// shape (see the programs/[programId] route), just at routine granularity
// and calling the server action directly instead of navigating -- a
// routine has nothing further to configure beyond the MVP assignment
// fields below (taxonomy v0.2 section 12): cadence (times per week,
// optional) and a short coach note (optional).
export function AssignMentalRoutineControl({ athleteId }: { athleteId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [routineKey, setRoutineKey] = useState<MentalRoutineKey>(MENTAL_ROUTINES[0].key);
  const [cadenceInput, setCadenceInput] = useState("");
  const [coachNote, setCoachNote] = useState("");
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
    const cadence = cadenceInput.trim() ? Number(cadenceInput) : null;
    if (cadence != null && (!Number.isFinite(cadence) || cadence <= 0)) {
      return setError("Cadence must be a positive number, or left blank.");
    }
    setIsPending(true);
    const result = await assignMentalRoutineToAthlete(athleteId, routineKey, { cadencePerWeek: cadence, coachNote: coachNote.trim() || null });
    setIsPending(false);
    if (result.error) return setError(result.error);
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="max-w-md space-y-2 rounded-control border border-black/10 p-3 dark:border-white/10">
      <label className="block">
        <span className={labelClass}>Routine</span>
        <select value={routineKey} onChange={(e) => setRoutineKey(e.target.value as MentalRoutineKey)} className={fieldClass} aria-label="Choose routine">
          {MENTAL_ROUTINES.map((routine) => (
            <option key={routine.key} value={routine.key}>
              {routine.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
        <label className="block">
          <span className={labelClass}>Times per week (optional)</span>
          <input
            type="number"
            min={1}
            value={cadenceInput}
            onChange={(e) => setCadenceInput(e.target.value)}
            placeholder="e.g. 2"
            className={fieldClass}
          />
        </label>
      </div>
      <label className="block">
        <span className={labelClass}>Note for this athlete (optional)</span>
        <textarea
          value={coachNote}
          onChange={(e) => setCoachNote(e.target.value)}
          rows={2}
          placeholder="Why you're assigning this, or what to focus on"
          className={fieldClass}
        />
      </label>
      <div className="flex items-center gap-3 pt-1">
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
