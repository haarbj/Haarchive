"use server";

import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { MENTAL_ROUTINES, type MentalRoutineKey } from "@/lib/mental-training/routines";

// Both tables are deny-all RLS (see the migration's own comment) -- every
// read and write here goes through the service-role client, gated by
// getAppSession() instead of a database policy. Mental Training is open
// to any signed-in account (not just a coached athlete), so the only
// check is "is someone signed in," matching how the route itself is
// gated by (protected)/layout.tsx alone.

export type MentalRoutineStatus = {
  routineKey: MentalRoutineKey;
  lastCompletedAt: string | null;
};

function isValidRoutineKey(key: string): key is MentalRoutineKey {
  return MENTAL_ROUTINES.some((routine) => routine.key === key);
}

/**
 * The signed-in athlete's own most recent completion of each routine, for
 * the index page. No streak, no count -- "last done" is the whole signal,
 * per the build prompt's "guides, not checklists" design principle.
 */
export async function loadMentalRoutineStatuses(): Promise<MentalRoutineStatus[]> {
  const session = await getAppSession();
  if (!session) return MENTAL_ROUTINES.map((routine) => ({ routineKey: routine.key, lastCompletedAt: null }));

  const admin = createServiceRoleClient();
  const { data: assignments } = await admin
    .from("mental_routine_assignments")
    .select("id, routine_key")
    .eq("athlete_id", session.userId)
    .returns<{ id: string; routine_key: string }[]>();

  const assignmentIds = (assignments ?? []).map((a) => a.id);
  const routineKeyByAssignmentId = new Map((assignments ?? []).map((a) => [a.id, a.routine_key]));

  const lastCompletedByRoutine = new Map<string, string>();
  if (assignmentIds.length > 0) {
    const { data: completions } = await admin
      .from("mental_routine_completions")
      .select("assignment_id, completed_at")
      .in("assignment_id", assignmentIds)
      .order("completed_at", { ascending: true })
      .returns<{ assignment_id: string; completed_at: string }[]>();
    for (const completion of completions ?? []) {
      const routineKey = routineKeyByAssignmentId.get(completion.assignment_id);
      if (routineKey) lastCompletedByRoutine.set(routineKey, completion.completed_at);
    }
  }

  return MENTAL_ROUTINES.map((routine) => ({
    routineKey: routine.key,
    lastCompletedAt: lastCompletedByRoutine.get(routine.key) ?? null,
  }));
}

export type CompleteRoutineState = { error?: string };

/**
 * Marks a routine done for today. If no assignment exists for this
 * athlete/routine/day (the common case in this prompt, before any coach-
 * assign UI exists), auto-creates a self-assignment row first (coach_id
 * null, published immediately -- it's the athlete's own record, not a
 * coach's draft), per the build prompt's decision 2. One completion row
 * per assignment: a second "mark complete" on the same day updates the
 * same completion row's timestamp rather than creating a duplicate, so
 * there's no multi-complete-per-day count to track.
 */
export async function completeMentalRoutine(routineKey: string): Promise<CompleteRoutineState> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in to mark a routine complete." };
  if (!isValidRoutineKey(routineKey)) return { error: "Unknown routine." };

  const admin = createServiceRoleClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: existing } = await admin
    .from("mental_routine_assignments")
    .select("id")
    .eq("athlete_id", session.userId)
    .eq("routine_key", routineKey)
    .eq("scheduled_date", today)
    .maybeSingle<{ id: string }>();

  let assignmentId = existing?.id ?? null;
  if (!assignmentId) {
    const { data: created, error: createError } = await admin
      .from("mental_routine_assignments")
      .insert({ athlete_id: session.userId, routine_key: routineKey, scheduled_date: today, published_at: new Date().toISOString() })
      .select("id")
      .single<{ id: string }>();
    if (createError || !created) return { error: createError?.message ?? "Could not record this routine." };
    assignmentId = created.id;
  }

  const { error: completionError } = await admin
    .from("mental_routine_completions")
    .upsert({ assignment_id: assignmentId, athlete_id: session.userId, completed_at: new Date().toISOString() }, { onConflict: "assignment_id" });
  if (completionError) return { error: completionError.message };

  revalidatePath("/mental-training");
  revalidatePath(`/mental-training/${routineKey}`);
  return {};
}
