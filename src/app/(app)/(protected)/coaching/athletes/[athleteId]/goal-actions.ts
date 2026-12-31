"use server";

import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { parseTimeToSeconds } from "@/lib/running-format";
import { goalSchema } from "@/lib/validation/onboarding";
import { getAthleteMostRecentRace } from "@/lib/private-coaching/pace-reference";
import { formatDate } from "@/lib/format";
import { formatClock } from "@/lib/running-format";
import {
  checkImpliedGoalPacePlausibility,
  eventDistanceLabel,
  formatGoalProgramWarning,
  goalDistanceLabel,
  isGoalProgramDistanceMismatch,
  type GoalProgramAdvisory,
} from "@/lib/private-coaching/goal-program-match";

export type UpdateAthleteGoalState = {
  error?: string;
  warning?: string;
  success?: boolean;
};

// The athlete's current, live-training program -- the thing a goal edit
// should be checked against, not whatever program they were assigned
// when some other, unrelated read happened to run. "Current" here means
// the training_phases row whose own date range contains today, same
// definition the rest of the schedule surface uses for "what phase am I
// in right now" -- not just "the most recently created phase," which
// would pick the wrong one for an athlete with a future-dated block
// already queued up behind their active one.
//
// Returns null (no program to check against -- the mismatch warning is
// skipped entirely, never a false "no mismatch") when the athlete has no
// current phase, or when that phase's own source_program_id is null.
// The latter is a real, accepted gap for athletes whose program library
// was reseeded with --replace after they were assigned (the FK is "on
// delete set null") -- see this task's own report for which athletes
// that currently affects.
async function loadCurrentProgramEventDistance(
  supabase: Awaited<ReturnType<typeof createClient>>,
  athleteId: string,
): Promise<{ eventDistance: string | null } | null> {
  const today = new Date().toISOString().slice(0, 10);
  const { data: phase } = await supabase
    .from("training_phases")
    .select("source_program_id")
    .eq("athlete_id", athleteId)
    .lte("start_date", today)
    .gte("end_date", today)
    .maybeSingle<{ source_program_id: string | null }>();
  if (!phase?.source_program_id) return null;

  const { data: program } = await supabase
    .from("training_programs")
    .select("event_distance")
    .eq("id", phase.source_program_id)
    .maybeSingle<{ event_distance: string | null }>();
  return program ? { eventDistance: program.event_distance } : null;
}

async function buildWarning(
  supabase: Awaited<ReturnType<typeof createClient>>,
  athleteId: string,
  athleteName: string,
  goal: { raceName: string; distanceM: number; goalTimeS: number | null },
): Promise<string | null> {
  const program = await loadCurrentProgramEventDistance(supabase, athleteId);
  const programEventLabel = program ? eventDistanceLabel(program.eventDistance) : null;
  const distanceMismatch = programEventLabel != null && isGoalProgramDistanceMismatch({ programEventDistance: program!.eventDistance, goalDistanceM: goal.distanceM });

  let impliedPaceImplausible: GoalProgramAdvisory["impliedPaceImplausible"];
  if (goal.goalTimeS != null) {
    const mostRecentRace = await getAthleteMostRecentRace(supabase, athleteId);
    const plausibility = checkImpliedGoalPacePlausibility({
      goalDistanceM: goal.distanceM,
      goalTimeS: goal.goalTimeS,
      mostRecentRace: mostRecentRace
        ? { raceName: mostRecentRace.raceName, raceDate: formatDate(mostRecentRace.raceDate), distanceM: mostRecentRace.distanceM, finishTimeS: mostRecentRace.finishTimeS }
        : null,
    });
    if (plausibility?.implausible) {
      impliedPaceImplausible = { predictedTimeLabel: formatClock(plausibility.predictedTimeS), predictedFromRaceLabel: plausibility.predictedFromRaceLabel };
    }
  }

  if (!distanceMismatch && !impliedPaceImplausible) return null;

  return formatGoalProgramWarning({
    athleteId,
    athleteName,
    goalRaceName: goal.raceName,
    goalDistanceLabel: goalDistanceLabel(goal.distanceM),
    goalTimeLabel: goal.goalTimeS != null ? formatClock(goal.goalTimeS) : null,
    programEventLabel: programEventLabel ?? "",
    distanceMismatch,
    impliedPaceImplausible,
  });
}

export async function updateAthleteGoal(
  _prevState: UpdateAthleteGoalState,
  formData: FormData,
): Promise<UpdateAthleteGoalState> {
  const session = await getAppSession();
  if (!session?.isPrivateCoach) return { error: "Not authorized." };

  const athleteId = formData.get("athleteId");
  const goalId = formData.get("goalId");
  if (typeof athleteId !== "string" || !athleteId || typeof goalId !== "string" || !goalId) {
    return { error: "Missing athlete or goal." };
  }

  const parsed = goalSchema.safeParse({
    raceName: formData.get("goalRaceName"),
    distanceM: formData.get("goalDistanceM"),
    goalTimeInput: formData.get("goalTimeInput") || undefined,
    goalDate: formData.get("goalDate") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the goal details." };
  }

  const goalTimeS = parsed.data.goalTimeInput ? parseTimeToSeconds(parsed.data.goalTimeInput) : null;
  if (parsed.data.goalTimeInput && goalTimeS === null) {
    return { error: "Enter the goal time as mm:ss or h:mm:ss." };
  }

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("goals")
    .select("race_name, distance_m, goal_time_s, goal_date")
    .eq("id", goalId)
    .eq("user_id", athleteId)
    .maybeSingle();

  // Relies on goals_update_private_coach RLS (coaches_this_athlete) to
  // scope this to an athlete this coach actually, actively coaches --
  // .eq("user_id", athleteId) here is belt-and-suspenders (a wrong/stale
  // athleteId can never silently touch a different athlete's goal), not
  // the real authorization boundary, same as deleteGoal's own precedent
  // in dashboard/actions.ts.
  const { data: after, error } = await supabase
    .from("goals")
    .update({
      race_name: parsed.data.raceName,
      distance_m: parsed.data.distanceM,
      goal_time_s: goalTimeS,
      goal_date: parsed.data.goalDate || null,
    })
    .eq("id", goalId)
    .eq("user_id", athleteId)
    .select("race_name, distance_m, goal_time_s, goal_date")
    .maybeSingle();

  if (error) return { error: error.message };
  if (!after) return { error: "You don't have an active coaching relationship with this athlete." };

  const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", athleteId).maybeSingle<{ display_name: string }>();

  const admin = createServiceRoleClient();
  await admin.from("audit_log").insert({
    actor_id: session.userId,
    action: "goal_edited",
    entity_type: "goals",
    entity_id: goalId,
    metadata: { athlete_id: athleteId, before, after },
  });

  const warning = await buildWarning(supabase, athleteId, profile?.display_name ?? "This athlete", {
    raceName: after.race_name,
    distanceM: after.distance_m,
    goalTimeS: after.goal_time_s,
  });

  revalidatePath(`/coaching/athletes/${athleteId}`);
  revalidatePath("/dashboard");

  return { success: true, warning: warning ?? undefined };
}
