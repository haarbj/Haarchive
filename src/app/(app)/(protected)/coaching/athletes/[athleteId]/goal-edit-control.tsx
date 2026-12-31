"use client";

import { useActionState, useId, useState } from "react";

import { updateAthleteGoal, type UpdateAthleteGoalState } from "./goal-actions";
import { GOAL_DISTANCES, dateFieldClass, fieldClass, labelClass } from "@/app/(app)/(protected)/dashboard/form-constants";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

type Goal = {
  id: string;
  race_name: string;
  distance_m: number;
  goal_time_s: number | null;
  goal_date: string | null;
};

function secondsToInput(seconds: number | null): string {
  if (!seconds) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const initialState: UpdateAthleteGoalState = {};

// The coach-facing counterpart to dashboard/edit-goal-form.tsx's
// EditGoalForm -- same fields, same validation, same "clear the time by
// leaving it blank" convention, pointed at updateAthleteGoal (goal-
// actions.ts) instead of the athlete's own updateGoal. The one real
// difference: a successful save doesn't auto-close the form the way
// EditGoalForm's onSaved callback does -- it can come back with a
// non-blocking `warning` (goal/program mismatch or an implausible goal
// time), and a warning the coach never saw because the form already
// collapsed isn't a warning. The coach closes it themselves via "Done."
//
// The inner form is a separate component, remounted via `key` each time
// "Edit goal" is clicked -- useActionState's own state (including a
// previous success/warning) otherwise survives a close/reopen, which
// would show last time's "Goal updated" card instead of a fresh form.
export function GoalEditControl({ athleteId, goal }: { athleteId: string; goal: Goal }) {
  const [editing, setEditing] = useState(false);
  const [editCount, setEditCount] = useState(0);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setEditCount((n) => n + 1);
          setEditing(true);
        }}
        className="mt-2 text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
      >
        Edit goal
      </button>
    );
  }

  return <GoalEditForm key={editCount} athleteId={athleteId} goal={goal} onClose={() => setEditing(false)} />;
}

function GoalEditForm({ athleteId, goal, onClose }: { athleteId: string; goal: Goal; onClose: () => void }) {
  const baseId = useId();
  const [state, formAction, isPending] = useActionState(updateAthleteGoal, initialState);
  const today = new Date().toISOString().slice(0, 10);

  if (state.success) {
    return (
      <Card padding="md" className="mt-3">
        <p className="text-sm font-medium text-zinc-900 dark:text-white">Goal updated.</p>
        {state.warning && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">{state.warning}</p>}
        <Button type="button" size="sm" className="mt-3" onClick={onClose}>
          Done
        </Button>
      </Card>
    );
  }

  return (
    <Card padding="md" className="mt-3">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Edit goal</h3>

      <form action={formAction} className="mt-3 space-y-4">
        <input type="hidden" name="athleteId" value={athleteId} />
        <input type="hidden" name="goalId" value={goal.id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${baseId}-race-name`} className={labelClass}>
              Goal race
            </label>
            <input id={`${baseId}-race-name`} name="goalRaceName" type="text" defaultValue={goal.race_name} required className={fieldClass} />
          </div>
          <div>
            <label htmlFor={`${baseId}-distance`} className={labelClass}>
              Distance
            </label>
            <select id={`${baseId}-distance`} name="goalDistanceM" defaultValue={goal.distance_m} required className={fieldClass}>
              {GOAL_DISTANCES.map((d) => (
                <option key={d.label} value={d.meters}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${baseId}-time`} className={labelClass}>
              Goal time (optional)
            </label>
            <input
              id={`${baseId}-time`}
              name="goalTimeInput"
              type="text"
              defaultValue={secondsToInput(goal.goal_time_s)}
              placeholder="mm:ss or h:mm:ss"
              autoComplete="off"
              className={fieldClass}
            />
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Leave blank to clear it.</p>
          </div>
          <div>
            <label htmlFor={`${baseId}-date`} className={labelClass}>
              Race date
            </label>
            <input id={`${baseId}-date`} name="goalDate" type="date" defaultValue={goal.goal_date ?? ""} min={today} className={dateFieldClass} />
          </div>
        </div>

        {state.error && <FormError>{state.error}</FormError>}

        <div className="flex items-center gap-4">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Saving…" : "Save changes"}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
