"use client";

import { useRouter } from "next/navigation";

import { unassignMentalRoutineFromAthlete } from "@/app/(app)/(protected)/mental-training/actions";
import { InlineUnassignButton } from "./inline-unassign-button";

// Prompt 6 (S-V01b): a remove control right next to each already-assigned
// routine's own card, not just inside the assign picker -- the person
// looking at "this routine is assigned" is exactly the person who should
// be able to undo it from the same spot, without opening a separate
// control to find it again.
//
// Prompt 7: uses InlineUnassignButton (a local two-step confirm), not
// the shared ConfirmButton -- see that file's own header for why the
// native window.confirm() it used made this control silently do nothing
// under automated verification.
export function UnassignMentalRoutineControl({ athleteId, routineKey, routineName }: { athleteId: string; routineKey: string; routineName: string }) {
  const router = useRouter();

  async function handleUnassign() {
    const result = await unassignMentalRoutineFromAthlete(athleteId, routineKey);
    if (!result.error) router.refresh();
    return result;
  }

  return (
    <div className="mt-1">
      <InlineUnassignButton
        action={handleUnassign}
        confirmMessage={`Unassign ${routineName}? Their practice history stays recorded.`}
        label="Unassign"
        ariaLabel={`Unassign ${routineName}`}
      />
    </div>
  );
}
