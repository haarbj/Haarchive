"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { assignMentalRoutineToAthlete, unassignMentalRoutineFromAthlete } from "@/app/(app)/(protected)/mental-training/actions";
import { MENTAL_ROUTINES, type MentalRoutineKey } from "@/lib/mental-training/routines";
import type { MentalRoutineStatus } from "@/lib/mental-training/status";
import { InlineUnassignButton } from "./inline-unassign-button";
import { fieldClass, labelClass } from "@/lib/form-styles";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

// Mirrors AssignToAthleteButton's own closed-button -> picker+Assign/Cancel
// shape (see the programs/[programId] route), just at routine granularity
// and calling the server action directly instead of navigating -- a
// routine has nothing further to configure beyond the MVP assignment
// fields below (taxonomy v0.2 section 12): cadence (times per week,
// optional) and a short coach note (optional).
//
// Prompt 6 (S-V01b): every routine currently coach-assigned to this
// athlete is listed with its own remove control -- a second place to
// unassign from, alongside the per-routine control on the status card
// list above it (this component takes `statuses` so it doesn't need its
// own data fetch for that list).
//
// Prompt 7: this list now renders in BOTH the closed state AND at the
// top of the open picker form. It previously rendered only in the
// closed state -- reopening the form to assign something else showed
// just a picker pre-selecting the first routine, with no sign the
// existing assignment (or a way to remove it) was still there, which is
// exactly what the independent verification pass flagged ("the assign
// form also does NOT list existing assignments with a remove option").
export function AssignMentalRoutineControl({ athleteId, statuses }: { athleteId: string; statuses: MentalRoutineStatus[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [routineKey, setRoutineKey] = useState<MentalRoutineKey>(MENTAL_ROUTINES[0].key);
  const [cadenceInput, setCadenceInput] = useState("");
  const [coachNote, setCoachNote] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignedRoutines = statuses.filter((s) => s.assignedByCoachName != null);

  async function handleUnassign(key: string) {
    const result = await unassignMentalRoutineFromAthlete(athleteId, key);
    if (!result.error) router.refresh();
    return result;
  }

  const assignedList =
    assignedRoutines.length > 0 ? (
      <ul className="max-w-md space-y-1">
        {assignedRoutines.map((status) => {
          const routine = MENTAL_ROUTINES.find((r) => r.key === status.routineKey);
          const label = routine?.name ?? status.routineKey;
          return (
            <li key={status.routineKey} className="flex items-center justify-between gap-3 text-sm text-zinc-700 dark:text-zinc-300">
              <span>
                {label}
                {status.cadencePerWeek ? <span className="text-zinc-500 dark:text-zinc-400"> &middot; {status.cadencePerWeek}x/week</span> : null}
              </span>
              <InlineUnassignButton
                action={() => handleUnassign(status.routineKey)}
                confirmMessage={`Unassign ${label}? Their practice history stays recorded.`}
                label="Unassign"
                ariaLabel={`Unassign ${label}`}
              />
            </li>
          );
        })}
      </ul>
    ) : null;

  if (!open) {
    return (
      <div className="space-y-2">
        {assignedList}
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          Assign a routine
        </Button>
      </div>
    );
  }

  async function handleAssign() {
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
    <div className="max-w-md space-y-3">
      {assignedRoutines.length > 0 ? (
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Currently assigned</p>
          <div className="mt-1.5">{assignedList}</div>
        </div>
      ) : null}

      <div className="space-y-2 rounded-control border border-black/10 p-3 dark:border-white/10">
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
          <Button type="button" size="sm" disabled={isPending} onClick={handleAssign}>
            {isPending ? "Assigning…" : "Assign"}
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
    </div>
  );
}
