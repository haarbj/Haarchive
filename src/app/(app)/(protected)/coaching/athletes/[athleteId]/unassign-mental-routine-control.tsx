"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { unassignMentalRoutineFromAthlete } from "@/app/(app)/(protected)/mental-training/actions";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { FormError } from "@/components/ui/form-error";

// Prompt 6 (S-V01b): a remove control right next to each already-assigned
// routine's own card, not just inside the assign picker -- the person
// looking at "this routine is assigned" is exactly the person who should
// be able to undo it from the same spot, without opening a separate
// control to find it again.
export function UnassignMentalRoutineControl({ athleteId, routineKey, routineName }: { athleteId: string; routineKey: string; routineName: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function handleUnassign() {
    const result = await unassignMentalRoutineFromAthlete(athleteId, routineKey);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-1">
      <ConfirmButton
        action={handleUnassign}
        confirmMessage={`Unassign ${routineName}? Their practice history stays recorded.`}
        label="Unassign"
        pendingLabel="Removing…"
        className="text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
      />
      {error ? (
        <div className="mt-1">
          <FormError>{error}</FormError>
        </div>
      ) : null}
    </div>
  );
}
