import { createServiceRoleClient } from "@/lib/db/service-role";
import { MENTAL_ROUTINES, type MentalRoutineKey } from "@/lib/mental-training/routines";

// The one place that reads mental_routine_assignments/mental_routine_completions
// for a given athlete, regardless of who's asking -- the athlete themselves
// (mental-training/actions.ts's loadMentalRoutineStatuses), their coach
// (the athlete detail page, via loadAthleteMentalRoutineAssignments), or
// Your Plan's payoff data (your-plan/data.ts, for both the real athlete
// route and the coach's read-only preview of it). Both tables are
// deny-all RLS, so this always goes through the service-role client --
// which means THIS FUNCTION DOES NO AUTHORIZATION OF ITS OWN. Every
// caller must already know it's allowed to see this athleteId's data
// (session.userId === athleteId, or an already-checked coach_athletes
// relationship) before calling it. Never import this from a "use client"
// file, and never call it with an athleteId the caller hasn't verified.

export type MentalRoutineStatus = {
  routineKey: MentalRoutineKey;
  lastCompletedAt: string | null;
  /** Null when no coach has assigned this routine (a self-chosen completion, or nothing at all). Set to the most recently assigning coach's display name otherwise -- picked by assignment created_at, not completion time, so it reflects who assigned it, not who's shown as having last done it. */
  assignedByCoachName: string | null;
};

type AssignmentRow = { id: string; routine_key: string; coach_id: string | null; created_at: string };
type CompletionRow = { assignment_id: string; completed_at: string };

export async function loadMentalRoutineStatusesForAthlete(athleteId: string): Promise<MentalRoutineStatus[]> {
  const admin = createServiceRoleClient();
  const { data: assignments } = await admin
    .from("mental_routine_assignments")
    .select("id, routine_key, coach_id, created_at")
    .eq("athlete_id", athleteId)
    .returns<AssignmentRow[]>();
  const assignmentRows = assignments ?? [];

  const routineKeyByAssignmentId = new Map(assignmentRows.map((a) => [a.id, a.routine_key]));

  // The latest coach-assigned row per routine, by created_at -- if a
  // routine was ever coach-assigned, it stays "assigned" even once that
  // assignment's own scheduled_date is in the past (see actions.ts's own
  // comment: assignment here means "a standing recommendation," not "a
  // specific day's task").
  const latestCoachAssignmentByRoutine = new Map<string, { coachId: string; createdAt: string }>();
  for (const a of assignmentRows) {
    if (!a.coach_id) continue;
    const existing = latestCoachAssignmentByRoutine.get(a.routine_key);
    if (!existing || a.created_at > existing.createdAt) {
      latestCoachAssignmentByRoutine.set(a.routine_key, { coachId: a.coach_id, createdAt: a.created_at });
    }
  }

  const coachIds = [...new Set([...latestCoachAssignmentByRoutine.values()].map((v) => v.coachId))];
  const coachNameById = new Map<string, string>();
  if (coachIds.length > 0) {
    const { data: coaches } = await admin.from("profiles").select("id, display_name").in("id", coachIds).returns<{ id: string; display_name: string }[]>();
    for (const c of coaches ?? []) coachNameById.set(c.id, c.display_name);
  }

  const assignmentIds = assignmentRows.map((a) => a.id);
  const lastCompletedByRoutine = new Map<string, string>();
  if (assignmentIds.length > 0) {
    const { data: completions } = await admin
      .from("mental_routine_completions")
      .select("assignment_id, completed_at")
      .in("assignment_id", assignmentIds)
      .order("completed_at", { ascending: true })
      .returns<CompletionRow[]>();
    for (const completion of completions ?? []) {
      const routineKey = routineKeyByAssignmentId.get(completion.assignment_id);
      if (routineKey) lastCompletedByRoutine.set(routineKey, completion.completed_at);
    }
  }

  return MENTAL_ROUTINES.map((routine) => {
    const coachAssignment = latestCoachAssignmentByRoutine.get(routine.key);
    return {
      routineKey: routine.key,
      lastCompletedAt: lastCompletedByRoutine.get(routine.key) ?? null,
      assignedByCoachName: coachAssignment ? (coachNameById.get(coachAssignment.coachId) ?? "your coach") : null,
    };
  });
}
