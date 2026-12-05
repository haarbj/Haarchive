"use server";

import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { MENTAL_ROUTINES, type MentalRoutineKey } from "@/lib/mental-training/routines";
import { loadMentalRoutineStatusesForAthlete, type MentalRoutineStatus } from "@/lib/mental-training/status";

// Both tables are deny-all RLS (see the migration's own comment) -- every
// read and write here goes through the service-role client. The athlete-
// facing functions below are gated by getAppSession() alone (Mental
// Training is open to any signed-in account); the coach-facing ones
// additionally check isPrivateCoach plus a real, active coach_athletes
// relationship with the target athlete, the same two-part check
// assign-program-actions.ts uses for every athlete-targeted write.

function isValidRoutineKey(key: string): key is MentalRoutineKey {
  return MENTAL_ROUTINES.some((routine) => routine.key === key);
}

/**
 * The signed-in athlete's own most recent completion of each routine, plus
 * which (if any) a coach assigned -- for the /mental-training index and
 * detail pages. No streak, no count -- "last done" is the whole signal,
 * per the build prompt's "guides, not checklists" design principle.
 */
export async function loadMentalRoutineStatuses(): Promise<MentalRoutineStatus[]> {
  const session = await getAppSession();
  if (!session) return MENTAL_ROUTINES.map((routine) => ({ routineKey: routine.key, lastCompletedAt: null, assignedByCoachName: null }));
  return loadMentalRoutineStatusesForAthlete(session.userId);
}

/**
 * The coach's own read of a specific athlete's assignments/completions --
 * the athlete detail page's "Mental Training" section. Authorized the
 * same way every other athlete-targeted coach read on this platform is:
 * a real, active coach_athletes row, checked against the session-scoped
 * client (real RLS), not assumed from isPrivateCoach alone.
 */
export async function loadAthleteMentalRoutineAssignments(athleteId: string): Promise<MentalRoutineStatus[]> {
  const session = await getAppSession();
  if (!session?.isPrivateCoach) return [];
  const supabase = await createClient();
  const { data: relationship } = await supabase
    .from("coach_athletes")
    .select("id")
    .eq("coach_id", session.userId)
    .eq("athlete_id", athleteId)
    .eq("status", "active")
    .maybeSingle<{ id: string }>();
  if (!relationship) return [];
  return loadMentalRoutineStatusesForAthlete(athleteId);
}

// Shared by completeMentalRoutine (self) and assignMentalRoutineToAthlete
// (coach) -- a day's assignment row is looked up once, and either reused
// or created once, in both call paths. Reusing an existing row rather
// than always inserting is what keeps "mark complete twice" and "assign
// then the athlete self-completes the same day" from ever producing two
// assignment rows for the same athlete/routine/day. When a coach claims
// an existing self-assigned row (assignedCoachId set), its coach_id is
// updated in place rather than left null -- the row becomes a real
// assignment from that point on, it never gets a second row alongside it.
async function findOrCreateTodayAssignment(
  admin: ReturnType<typeof createServiceRoleClient>,
  athleteId: string,
  routineKey: string,
  assignedCoachId?: string,
): Promise<{ id: string } | { error: string }> {
  const today = new Date().toISOString().slice(0, 10);

  const { data: existing } = await admin
    .from("mental_routine_assignments")
    .select("id, coach_id")
    .eq("athlete_id", athleteId)
    .eq("routine_key", routineKey)
    .eq("scheduled_date", today)
    .maybeSingle<{ id: string; coach_id: string | null }>();

  if (existing) {
    if (assignedCoachId && existing.coach_id !== assignedCoachId) {
      const { error } = await admin.from("mental_routine_assignments").update({ coach_id: assignedCoachId }).eq("id", existing.id);
      if (error) return { error: error.message };
    }
    return { id: existing.id };
  }

  const { data: created, error: createError } = await admin
    .from("mental_routine_assignments")
    .insert({
      athlete_id: athleteId,
      routine_key: routineKey,
      scheduled_date: today,
      published_at: new Date().toISOString(),
      ...(assignedCoachId ? { coach_id: assignedCoachId } : {}),
    })
    .select("id")
    .single<{ id: string }>();
  if (createError || !created) return { error: createError?.message ?? "Could not record this routine." };
  return { id: created.id };
}

export type CompleteRoutineState = { error?: string };

/**
 * Marks a routine done for today, whether or not a coach assigned it.
 * Reuses today's assignment row if one already exists (self- or coach-
 * created); otherwise auto-creates a self-assignment (coach_id null),
 * per decision 2. One completion row per assignment: calling this twice
 * the same day (from any trigger, see below) updates the same completion
 * row's timestamp rather than creating a duplicate.
 *
 * This is the one completion entrypoint, not "the button's" function --
 * completion should come from the routine's own action wherever it has
 * one (a saved field, a finished video, added per-routine in Prompt 3),
 * not only from a manual click. MarkCompleteButton is just today's one
 * caller, because neither Routine 0 nor Routine 1 has a trackable action
 * yet; a future action-based completion calls this exact function too,
 * it does not get its own parallel write path.
 */
export async function completeMentalRoutine(routineKey: string): Promise<CompleteRoutineState> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in to mark a routine complete." };
  if (!isValidRoutineKey(routineKey)) return { error: "Unknown routine." };

  const admin = createServiceRoleClient();
  const result = await findOrCreateTodayAssignment(admin, session.userId, routineKey);
  if ("error" in result) return { error: result.error };

  const { error: completionError } = await admin
    .from("mental_routine_completions")
    .upsert({ assignment_id: result.id, athlete_id: session.userId, completed_at: new Date().toISOString() }, { onConflict: "assignment_id" });
  if (completionError) return { error: completionError.message };

  revalidatePath("/mental-training");
  revalidatePath(`/mental-training/${routineKey}`);
  revalidatePath("/coaching/your-plan");
  return {};
}

export type AssignRoutineState = { error?: string };

/**
 * A coach assigning Routine 0 or Routine 1 to one of their athletes --
 * the athlete detail page's "Mental Training" section. Only Routines 0
 * and 1 are assignable, by construction: isValidRoutineKey checks against
 * MENTAL_ROUTINES, which currently holds exactly those two (see
 * routines.ts).
 */
export async function assignMentalRoutineToAthlete(athleteId: string, routineKey: string): Promise<AssignRoutineState> {
  const session = await getAppSession();
  if (!session?.isPrivateCoach) return { error: "Not authorized." };
  if (!isValidRoutineKey(routineKey)) return { error: "Unknown routine." };

  const supabase = await createClient();
  const { data: relationship } = await supabase
    .from("coach_athletes")
    .select("id")
    .eq("coach_id", session.userId)
    .eq("athlete_id", athleteId)
    .eq("status", "active")
    .maybeSingle<{ id: string }>();
  if (!relationship) return { error: "You don't coach this athlete." };

  const admin = createServiceRoleClient();
  const result = await findOrCreateTodayAssignment(admin, athleteId, routineKey, session.userId);
  if ("error" in result) return { error: result.error };

  revalidatePath(`/coaching/athletes/${athleteId}`);
  revalidatePath("/coaching/your-plan");
  return {};
}
