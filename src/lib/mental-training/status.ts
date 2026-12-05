import { createServiceRoleClient } from "@/lib/db/service-role";
import { MENTAL_ROUTINES, type MentalArtifactType, type MentalRoutineKey } from "@/lib/mental-training/routines";
import { mostRecentMonday, addDays } from "@/lib/week";

// The one place that reads mental_routine_assignments/mental_routine_practices/
// mental_routine_completions/mental_athlete_artifacts for a given athlete,
// regardless of who's asking -- the athlete themselves (mental-training/
// actions.ts's loadMentalRoutineStatuses), their coach (the athlete
// detail page, the roster), or Your Plan's payoff data (both the real
// athlete route and the coach's read-only preview of it). Every table
// here is deny-all RLS, so every function below goes through the
// service-role client -- which means NONE OF THEM DOES AUTHORIZATION OF
// ITS OWN. Every caller must already know it's allowed to see this
// athleteId's data (session.userId === athleteId, or an already-checked
// coach_athletes relationship) before calling any export here. Never
// import this from a "use client" file, and never call one of these with
// an athleteId the caller hasn't verified.
//
// Practice events (mental_routine_practices) are the source of truth,
// never overwritten. mental_routine_completions stays a derived "latest
// state" pointer per assignment (see the practice-events migration's own
// header comment) -- this file reads last_practiced_at from it for "last
// done" rather than re-deriving the latest practice from the full event
// history every time, but weekly progress and the full practice history
// both read mental_routine_practices directly, since that's the only
// place the individual events actually live.

export type MentalRoutineStatus = {
  routineKey: MentalRoutineKey;
  lastCompletedAt: string | null;
  /** Null when no coach has assigned this routine (a self-chosen practice, or nothing at all). Set to the most recently assigning coach's display name otherwise -- picked by assignment created_at, not practice time, so it reflects who assigned it. */
  assignedByCoachName: string | null;
  /** From the most recent coach-assigned row for this routine, if any -- the MVP assignment fields (taxonomy v0.2 section 12). Null when nothing is set or nothing is coach-assigned. */
  cadencePerWeek: number | null;
  coachNote: string | null;
};

type AssignmentRow = { id: string; routine_key: string; coach_id: string | null; created_at: string; cadence_per_week: number | null; coach_note: string | null };
type CompletionRow = { assignment_id: string; last_practiced_at: string | null };

export async function loadMentalRoutineStatusesForAthlete(athleteId: string): Promise<MentalRoutineStatus[]> {
  const admin = createServiceRoleClient();
  const { data: assignments } = await admin
    .from("mental_routine_assignments")
    .select("id, routine_key, coach_id, created_at, cadence_per_week, coach_note")
    .eq("athlete_id", athleteId)
    .returns<AssignmentRow[]>();
  const assignmentRows = assignments ?? [];

  const routineKeyByAssignmentId = new Map(assignmentRows.map((a) => [a.id, a.routine_key]));

  // The latest coach-assigned row per routine, by created_at -- if a
  // routine was ever coach-assigned, it stays "assigned" even once that
  // assignment's own scheduled_date is in the past (assignment here means
  // a standing recommendation, not a specific day's task).
  const latestCoachAssignmentByRoutine = new Map<string, AssignmentRow>();
  for (const a of assignmentRows) {
    if (!a.coach_id) continue;
    const existing = latestCoachAssignmentByRoutine.get(a.routine_key);
    if (!existing || a.created_at > existing.created_at) latestCoachAssignmentByRoutine.set(a.routine_key, a);
  }

  const coachIds = [...new Set([...latestCoachAssignmentByRoutine.values()].map((v) => v.coach_id!))];
  const assignmentIds = assignmentRows.map((a) => a.id);

  // These two reads are independent of each other -- both depend only on
  // the assignments query above, not on one another -- so they run in
  // parallel rather than as a second, then a third, sequential round
  // trip. A coach's roster and an athlete's own skill pages both call
  // this function on every navigation, so each avoided round trip is
  // real, repeated latency, not a one-time cost.
  const [{ data: coaches }, { data: completions }] = await Promise.all([
    coachIds.length > 0
      ? admin.from("profiles").select("id, display_name").in("id", coachIds).returns<{ id: string; display_name: string }[]>()
      : Promise.resolve({ data: [] as { id: string; display_name: string }[] }),
    assignmentIds.length > 0
      ? admin.from("mental_routine_completions").select("assignment_id, last_practiced_at").in("assignment_id", assignmentIds).returns<CompletionRow[]>()
      : Promise.resolve({ data: [] as CompletionRow[] }),
  ]);

  const coachNameById = new Map<string, string>();
  for (const c of coaches ?? []) coachNameById.set(c.id, c.display_name);

  const lastPracticedByRoutine = new Map<string, string>();
  for (const completion of completions ?? []) {
    if (!completion.last_practiced_at) continue;
    const routineKey = routineKeyByAssignmentId.get(completion.assignment_id);
    const existing = routineKey ? lastPracticedByRoutine.get(routineKey) : undefined;
    if (routineKey && (!existing || completion.last_practiced_at > existing)) {
      lastPracticedByRoutine.set(routineKey, completion.last_practiced_at);
    }
  }

  return MENTAL_ROUTINES.map((routine) => {
    const coachAssignment = latestCoachAssignmentByRoutine.get(routine.key);
    return {
      routineKey: routine.key,
      lastCompletedAt: lastPracticedByRoutine.get(routine.key) ?? null,
      assignedByCoachName: coachAssignment ? (coachNameById.get(coachAssignment.coach_id!) ?? "your coach") : null,
      cadencePerWeek: coachAssignment?.cadence_per_week ?? null,
      coachNote: coachAssignment?.coach_note ?? null,
    };
  });
}

export type MentalPracticeHistoryEntry = {
  routineKey: string;
  practicedAt: string;
  completionSource: "button" | "action";
  usedInRun: boolean | null;
  reflectionText: string | null;
};

/** Full practice history for one athlete, newest first -- the athlete detail page's own requirement, not shown to the athlete themselves as a feed (no streaks/scores athlete-facing). */
export async function loadMentalPracticeHistoryForAthlete(athleteId: string): Promise<MentalPracticeHistoryEntry[]> {
  const admin = createServiceRoleClient();
  const { data: assignments } = await admin
    .from("mental_routine_assignments")
    .select("id, routine_key")
    .eq("athlete_id", athleteId)
    .returns<{ id: string; routine_key: string }[]>();
  const assignmentRows = assignments ?? [];
  if (assignmentRows.length === 0) return [];

  const routineKeyByAssignmentId = new Map(assignmentRows.map((a) => [a.id, a.routine_key]));
  const { data: practices } = await admin
    .from("mental_routine_practices")
    .select("assignment_id, practiced_at, completion_source, used_in_run, reflection_text")
    .in(
      "assignment_id",
      assignmentRows.map((a) => a.id),
    )
    .order("practiced_at", { ascending: false })
    .returns<{ assignment_id: string; practiced_at: string; completion_source: "button" | "action"; used_in_run: boolean | null; reflection_text: string | null }[]>();

  return (practices ?? []).map((p) => ({
    routineKey: routineKeyByAssignmentId.get(p.assignment_id) ?? p.assignment_id,
    practicedAt: p.practiced_at,
    completionSource: p.completion_source,
    usedInRun: p.used_in_run,
    reflectionText: p.reflection_text,
  }));
}

// "What day is it, in the calendar sense, in this timezone" -- same
// en-CA formatting trick as week.ts's own todayInTimeZone, applied to an
// arbitrary timestamp rather than always "now," since a practice event's
// own practiced_at is what needs to land on the right side of a Monday
// boundary, not the current moment.
function calendarDateInTimeZone(isoTimestamp: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(isoTimestamp));
  } catch {
    return isoTimestamp.slice(0, 10);
  }
}

const ROSTER_TIME_ZONE = "America/Phoenix";

export type RosterMentalRoutineProgress = {
  routineKey: string;
  routineName: string;
  cadencePerWeek: number | null;
  practicedThisWeek: number;
};

/**
 * Batched weekly-vs-cadence progress for an entire roster, the same
 * `.in(athlete_id, ids)` discipline every other roster figure follows
 * (never one query per athlete). Only ever includes routines this coach
 * has actually assigned (coach_id set) -- a self-chosen routine an
 * athlete practices on their own doesn't appear on the coach's roster,
 * same as Prompt 2's own rule for the Your Plan card. Recurring practice
 * is never reset destructively: a routine practiced Monday and missed
 * Thursday still shows 1 of N for the week, not 0.
 */
export async function loadWeeklyMentalProgressForRoster(athleteIds: string[]): Promise<Map<string, RosterMentalRoutineProgress[]>> {
  const result = new Map<string, RosterMentalRoutineProgress[]>();
  if (athleteIds.length === 0) return result;

  const admin = createServiceRoleClient();
  const { data: assignments } = await admin
    .from("mental_routine_assignments")
    .select("id, athlete_id, routine_key, coach_id, created_at, cadence_per_week")
    .in("athlete_id", athleteIds)
    .not("coach_id", "is", null)
    .returns<{ id: string; athlete_id: string; routine_key: string; coach_id: string; created_at: string; cadence_per_week: number | null }[]>();
  const assignmentRows = assignments ?? [];
  if (assignmentRows.length === 0) return result;

  // One current assignment per athlete/routine for display purposes --
  // the latest coach-assigned row's own cadence, mirroring
  // loadMentalRoutineStatusesForAthlete's own "latest wins" rule.
  const latestByAthleteRoutine = new Map<string, (typeof assignmentRows)[number]>();
  for (const a of assignmentRows) {
    const mapKey = `${a.athlete_id}:${a.routine_key}`;
    const existing = latestByAthleteRoutine.get(mapKey);
    if (!existing || a.created_at > existing.created_at) latestByAthleteRoutine.set(mapKey, a);
  }

  const assignmentIdToAthleteRoutine = new Map(assignmentRows.map((a) => [a.id, { athleteId: a.athlete_id, routineKey: a.routine_key }]));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: ROSTER_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const weekStart = mostRecentMonday(new Date(`${today}T00:00:00Z`));
  const weekEnd = addDays(weekStart, 6);

  const { data: practices } = await admin
    .from("mental_routine_practices")
    .select("assignment_id, practiced_at")
    .in(
      "assignment_id",
      assignmentRows.map((a) => a.id),
    )
    .returns<{ assignment_id: string; practiced_at: string }[]>();

  const practiceCountThisWeek = new Map<string, number>();
  for (const practice of practices ?? []) {
    const practiceDate = calendarDateInTimeZone(practice.practiced_at, ROSTER_TIME_ZONE);
    if (practiceDate < weekStart || practiceDate > weekEnd) continue;
    const ref = assignmentIdToAthleteRoutine.get(practice.assignment_id);
    if (!ref) continue;
    const mapKey = `${ref.athleteId}:${ref.routineKey}`;
    practiceCountThisWeek.set(mapKey, (practiceCountThisWeek.get(mapKey) ?? 0) + 1);
  }

  for (const [mapKey, assignment] of latestByAthleteRoutine) {
    const routine = MENTAL_ROUTINES.find((r) => r.key === assignment.routine_key);
    const entry: RosterMentalRoutineProgress = {
      routineKey: assignment.routine_key,
      routineName: routine?.name ?? assignment.routine_key,
      cadencePerWeek: assignment.cadence_per_week,
      practicedThisWeek: practiceCountThisWeek.get(mapKey) ?? 0,
    };
    const list = result.get(assignment.athlete_id) ?? [];
    list.push(entry);
    result.set(assignment.athlete_id, list);
  }

  return result;
}

export type MentalArtifact = {
  artifactType: MentalArtifactType;
  content: string;
  contextLabel: string | null;
  updatedAt: string;
};

/** The athlete's own most recent artifact of each type -- self-only read (see this file's own header: callers authorize, this function doesn't). Used to prefill a routine's save form and to let Race Preparation display what's already saved. */
export async function loadMentalArtifactsForAthlete(athleteId: string): Promise<Record<MentalArtifactType, MentalArtifact | null>> {
  const admin = createServiceRoleClient();
  const { data: rows } = await admin
    .from("mental_athlete_artifacts")
    .select("artifact_type, content, context_label, updated_at")
    .eq("athlete_id", athleteId)
    .order("updated_at", { ascending: false })
    .returns<{ artifact_type: MentalArtifactType; content: string; context_label: string | null; updated_at: string }[]>();

  const result: Record<MentalArtifactType, MentalArtifact | null> = {
    purpose_statement: null,
    cue_words: null,
    segment_strategy: null,
    // purpose_sitting is deliberately never populated through this
    // generic "latest row of this type" reader -- it has three
    // independent rows per athlete (one per sitting, distinguished by
    // context_label), not one. loadPurposeSittingsForAthlete below is
    // the real reader for it.
    purpose_sitting: null,
    if_then_plan: null,
  };
  for (const row of rows ?? []) {
    if (row.artifact_type === "purpose_sitting") continue;
    if (result[row.artifact_type]) continue; // already have the latest (rows are newest-first)
    result[row.artifact_type] = { artifactType: row.artifact_type, content: row.content, contextLabel: row.context_label, updatedAt: row.updated_at };
  }
  return result;
}

export type PurposeSittingNumber = "1" | "2" | "3";

/** Goal Setting's three resumable sittings (Priority 2) -- each is its own row (artifact_type 'purpose_sitting', context_label '1'/'2'/'3'), read independently so one sitting's save never overwrites another's. Self-only, same rule as every other artifact reader in this file. */
export async function loadPurposeSittingsForAthlete(athleteId: string): Promise<Record<PurposeSittingNumber, MentalArtifact | null>> {
  const admin = createServiceRoleClient();
  const { data: rows } = await admin
    .from("mental_athlete_artifacts")
    .select("content, context_label, updated_at")
    .eq("athlete_id", athleteId)
    .eq("artifact_type", "purpose_sitting")
    .order("updated_at", { ascending: false })
    .returns<{ content: string; context_label: string | null; updated_at: string }[]>();

  const result: Record<PurposeSittingNumber, MentalArtifact | null> = { "1": null, "2": null, "3": null };
  for (const row of rows ?? []) {
    const sittingNumber = row.context_label as PurposeSittingNumber | null;
    if (!sittingNumber || !(sittingNumber in result) || result[sittingNumber]) continue;
    result[sittingNumber] = { artifactType: "purpose_sitting", content: row.content, contextLabel: row.context_label, updatedAt: row.updated_at };
  }
  return result;
}
