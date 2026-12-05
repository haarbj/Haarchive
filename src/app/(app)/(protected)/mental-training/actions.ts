"use server";

import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { MENTAL_ROUTINES, type MentalArtifactType, type MentalRoutineKey } from "@/lib/mental-training/routines";
import {
  loadMentalArtifactsForAthlete,
  loadMentalPracticeHistoryForAthlete,
  loadMentalRoutineStatusesForAthlete,
  loadPurposeSittingsForAthlete,
  type MentalArtifact,
  type MentalPracticeHistoryEntry,
  type MentalRoutineStatus,
  type PurposeSittingNumber,
} from "@/lib/mental-training/status";

// Both the Prompt 1 tables and the practice-events tables added in this
// build (mental_routine_practices, mental_athlete_artifacts) are deny-all
// RLS -- every read and write here goes through the service-role client.
// The athlete-facing functions are gated by getAppSession() alone (Mental
// Training is open to any signed-in account); the coach-facing ones
// additionally check isPrivateCoach plus a real, active coach_athletes
// relationship with the target athlete, the same two-part check
// assign-program-actions.ts uses for every athlete-targeted write. There
// is no coach read path for private artifacts anywhere in this file --
// loadMentalArtifact(s) below are self-only (session.userId), full stop,
// never parameterized by an arbitrary athleteId.

function isValidRoutineKey(key: string): key is MentalRoutineKey {
  return MENTAL_ROUTINES.some((routine) => routine.key === key);
}

/**
 * The signed-in athlete's own most recent practice of each routine, plus
 * which (if any) a coach assigned, for the /mental-training index and
 * detail pages. No streak, no count -- "last practiced" is the whole
 * signal, per the taxonomy's "guides, not checklists" / no-compliance-
 * framing rule.
 */
export async function loadMentalRoutineStatuses(): Promise<MentalRoutineStatus[]> {
  const session = await getAppSession();
  if (!session) {
    return MENTAL_ROUTINES.map((routine) => ({
      routineKey: routine.key,
      lastCompletedAt: null,
      assignedByCoachName: null,
      cadencePerWeek: null,
      coachNote: null,
    }));
  }
  return loadMentalRoutineStatusesForAthlete(session.userId);
}

/**
 * The coach's own read of a specific athlete's assignments, cadence
 * progress, and practice state -- the athlete detail page's "Mental
 * Training" section. Authorized the same way every other athlete-
 * targeted coach read on this platform is: a real, active coach_athletes
 * row, checked against the session-scoped client (real RLS), not assumed
 * from isPrivateCoach alone. Never returns artifact content -- the coach
 * sees assignment and practice activity, never what the athlete wrote.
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

/** The coach's own read of a specific athlete's full practice history (newest first) -- same authorization as loadAthleteMentalRoutineAssignments, and the same "never returns artifact content" rule. */
export async function loadAthleteMentalPracticeHistory(athleteId: string): Promise<MentalPracticeHistoryEntry[]> {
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
  return loadMentalPracticeHistoryForAthlete(athleteId);
}

/** The signed-in athlete's own saved artifacts (purpose statement, cue words, segment strategy) -- self only, never parameterized by another athleteId. Used to prefill a routine's save form and to let Race Preparation show what's already saved. */
export async function loadMyMentalArtifacts(): Promise<Record<MentalArtifactType, MentalArtifact | null>> {
  const session = await getAppSession();
  if (!session) return { purpose_statement: null, cue_words: null, segment_strategy: null, purpose_sitting: null, if_then_plan: null };
  return loadMentalArtifactsForAthlete(session.userId);
}

// Shared by completeMentalRoutine (self) and assignMentalRoutineToAthlete
// (coach) -- a day's assignment row is looked up once, and either reused
// or created once, in both call paths. Reusing an existing row rather
// than always inserting is what keeps "practice twice in one day" and
// "assign then the athlete self-practices the same day" from ever
// producing two assignment rows for the same athlete/routine/day. When a
// coach claims an existing self-assigned row (assignedCoachId set), its
// coach_id is updated in place rather than left null, and its
// cadence/coach_note are set too -- the row becomes a real assignment
// from that point on, it never gets a second row alongside it.
async function findOrCreateTodayAssignment(
  admin: ReturnType<typeof createServiceRoleClient>,
  athleteId: string,
  routineKey: string,
  assign?: { coachId: string; cadencePerWeek: number | null; coachNote: string | null },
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
    if (assign) {
      const { error } = await admin
        .from("mental_routine_assignments")
        .update({ coach_id: assign.coachId, cadence_per_week: assign.cadencePerWeek, coach_note: assign.coachNote })
        .eq("id", existing.id);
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
      ...(assign ? { coach_id: assign.coachId, cadence_per_week: assign.cadencePerWeek, coach_note: assign.coachNote } : {}),
    })
    .select("id")
    .single<{ id: string }>();
  if (createError || !created) return { error: createError?.message ?? "Could not record this routine." };
  return { id: created.id };
}

// Inserts one practice event (the source of truth, never overwritten)
// and upserts the derived mental_routine_completions pointer by
// assignment_id (latest state only -- see the practice-events
// migration's own header comment). Shared by completeMentalRoutine (the
// manual fallback) and the three artifact-save actions below (the
// trackable action) -- there is exactly one write path into
// mental_routine_practices, never a second one per trigger.
async function recordPractice(
  admin: ReturnType<typeof createServiceRoleClient>,
  params: { athleteId: string; assignmentId: string; routineKey: string; completionSource: "button" | "action" },
): Promise<{ error?: string; practiceEventId?: string }> {
  const routine = MENTAL_ROUTINES.find((r) => r.key === params.routineKey);
  const practicedAt = new Date().toISOString();

  const { data: practice, error: practiceError } = await admin
    .from("mental_routine_practices")
    .insert({
      assignment_id: params.assignmentId,
      routine_key: params.routineKey,
      practiced_at: practicedAt,
      completion_source: params.completionSource,
      routine_version: routine?.version ?? null,
    })
    .select("id")
    .single<{ id: string }>();
  if (practiceError || !practice) return { error: practiceError?.message ?? "Could not record this practice." };

  const { error: completionError } = await admin.from("mental_routine_completions").upsert(
    {
      assignment_id: params.assignmentId,
      athlete_id: params.athleteId,
      completed_at: practicedAt,
      latest_practice_event_id: practice.id,
      last_practiced_at: practicedAt,
    },
    { onConflict: "assignment_id" },
  );
  if (completionError) return { error: completionError.message };

  return { practiceEventId: practice.id };
}

export type CompleteRoutineState = { error?: string; practiceEventId?: string };

/**
 * Marks a routine practiced today, whether or not a coach assigned it.
 * This is the one completion entrypoint, not "the button's" function --
 * completion should come from the routine's own action wherever it has
 * one (saving a purpose statement, cue words, a segment strategy, below),
 * not only from a manual click. MarkCompleteButton is today's caller for
 * every routine with hasTrackableAction false; the three save actions
 * below call recordPractice directly instead, with completionSource
 * 'action'. Reuses today's assignment row if one already exists (self-
 * or coach-created); otherwise auto-creates a self-assignment (coach_id
 * null), per decision 2 from Prompt 1. Returns the new practice event's
 * id so the caller can offer the minimal optional reflection against it.
 */
export async function completeMentalRoutine(routineKey: string): Promise<CompleteRoutineState> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in to mark a routine complete." };
  if (!isValidRoutineKey(routineKey)) return { error: "Unknown routine." };

  const admin = createServiceRoleClient();
  const assignmentResult = await findOrCreateTodayAssignment(admin, session.userId, routineKey);
  if ("error" in assignmentResult) return { error: assignmentResult.error };

  const practiceResult = await recordPractice(admin, {
    athleteId: session.userId,
    assignmentId: assignmentResult.id,
    routineKey,
    completionSource: "button",
  });
  if (practiceResult.error) return { error: practiceResult.error };

  revalidatePath("/mental-training");
  revalidatePath(`/mental-training/${routineKey}`);
  revalidatePath("/coaching/your-plan");
  return { practiceEventId: practiceResult.practiceEventId };
}

export type SaveReflectionState = { error?: string };

/**
 * The minimal optional reflection (taxonomy v0.2 section 10): one
 * optional yes/no ("did you use this during your run") plus optional
 * free text, saved against the specific practice event completing a
 * routine just created. Private by default -- there is no coach read
 * path for reflection_text anywhere in this file. Ownership is checked
 * through the practice's own assignment (assignment.athlete_id must be
 * the caller), not just trusted from the client-supplied id.
 */
export async function saveMentalPracticeReflection(
  practiceEventId: string,
  reflection: { usedInRun: boolean | null; reflectionText: string | null },
): Promise<SaveReflectionState> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in to save a reflection." };

  const admin = createServiceRoleClient();
  const { data: practice } = await admin
    .from("mental_routine_practices")
    .select("id, assignment_id")
    .eq("id", practiceEventId)
    .maybeSingle<{ id: string; assignment_id: string }>();
  if (!practice) return { error: "Practice not found." };

  const { data: assignment } = await admin
    .from("mental_routine_assignments")
    .select("athlete_id")
    .eq("id", practice.assignment_id)
    .maybeSingle<{ athlete_id: string }>();
  if (!assignment || assignment.athlete_id !== session.userId) return { error: "Not authorized." };

  const { error } = await admin
    .from("mental_routine_practices")
    .update({ used_in_run: reflection.usedInRun, reflection_text: reflection.reflectionText?.trim() || null })
    .eq("id", practiceEventId);
  if (error) return { error: error.message };
  return {};
}

export type SaveArtifactState = { error?: string; practiceEventId?: string };

// One shared internal writer for all three artifact types -- the public
// API stays three separately named actions (savePurposeStatement,
// saveCueWords, saveSegmentStrategy) since each is its own trackable
// action for a different routine, but the actual write (validate, save,
// record a practice) is identical in shape for all three.
async function saveArtifactInternal(
  artifactType: MentalArtifactType,
  routineKey: string,
  content: string,
  contextLabel: string | null,
): Promise<SaveArtifactState> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in to save this." };
  const trimmed = content.trim();
  if (!trimmed) return { error: "Write something before saving." };

  const admin = createServiceRoleClient();

  if (artifactType === "purpose_statement") {
    // Exactly one current row per athlete (the migration's own unique
    // index enforces it at the database level too) -- but that index is
    // partial (`where artifact_type = 'purpose_statement'`), which
    // Postgres's ON CONFLICT can't target through a plain column-list
    // upsert. Find-then-update-or-insert instead, the same pattern
    // findOrCreateTodayAssignment already uses, rather than relying on
    // an upsert whose onConflict target doesn't actually exist.
    const { data: existing } = await admin
      .from("mental_athlete_artifacts")
      .select("id")
      .eq("athlete_id", session.userId)
      .eq("artifact_type", artifactType)
      .maybeSingle<{ id: string }>();

    const { error } = existing
      ? await admin
          .from("mental_athlete_artifacts")
          .update({ content: trimmed, context_label: contextLabel, updated_at: new Date().toISOString() })
          .eq("id", existing.id)
      : await admin.from("mental_athlete_artifacts").insert({ athlete_id: session.userId, artifact_type: artifactType, content: trimmed, context_label: contextLabel });
    if (error) return { error: error.message };
  } else {
    // cue_words/segment_strategy deliberately allow more than one row
    // (a segment strategy names the specific race it prepares for) --
    // saving inserts a new row rather than overwriting the last one.
    const { error } = await admin
      .from("mental_athlete_artifacts")
      .insert({ athlete_id: session.userId, artifact_type: artifactType, content: trimmed, context_label: contextLabel });
    if (error) return { error: error.message };
  }

  const assignmentResult = await findOrCreateTodayAssignment(admin, session.userId, routineKey);
  if ("error" in assignmentResult) return { error: assignmentResult.error };
  const practiceResult = await recordPractice(admin, { athleteId: session.userId, assignmentId: assignmentResult.id, routineKey, completionSource: "action" });
  if (practiceResult.error) return { error: practiceResult.error };

  revalidatePath("/mental-training");
  revalidatePath(`/mental-training/${routineKey}`);
  // Purpose statement, cue words, segment strategy, and if-then plans
  // (every artifact type this function ever writes) are all also read
  // and saved from inside the Race Preparation workspace (Prompt 5) --
  // revalidated here too so a save made from that page shows fresh data
  // on return, without a second write path.
  revalidatePath("/mental-training/race-preparation");
  revalidatePath("/coaching/your-plan");
  return { practiceEventId: practiceResult.practiceEventId };
}

/** Skill 1's trackable action: saving the Statement of Purpose records a practice for goal-purpose-setting. Private by default -- athlete only, see this file's header. */
export async function savePurposeStatement(content: string, contextLabel: string | null = null): Promise<SaveArtifactState> {
  return saveArtifactInternal("purpose_statement", "goal-purpose-setting", content, contextLabel);
}

/** Skill 4's trackable action (Prompt 4): saving an if-then plan records a practice for thought-regulation-if-then. Allows more than one row, same as cue_words/segment_strategy -- a plan is written per situation, not overwritten. */
export async function saveIfThenPlan(content: string, contextLabel: string | null = null): Promise<SaveArtifactState> {
  return saveArtifactInternal("if_then_plan", "thought-regulation-if-then", content, contextLabel);
}

/** The signed-in athlete's own three Goal Setting sittings (Priority 2) -- self only. */
export async function loadMyPurposeSittings(): Promise<Record<PurposeSittingNumber, MentalArtifact | null>> {
  const session = await getAppSession();
  if (!session) return { "1": null, "2": null, "3": null };
  return loadPurposeSittingsForAthlete(session.userId);
}

export type SaveSittingState = { error?: string; practiceEventId?: string };

/**
 * One of Goal Setting's three resumable sittings (Priority 2). Each
 * sitting is its own singleton row -- found by (athlete_id, artifact_type
 * 'purpose_sitting', context_label = the sitting number), not just
 * (athlete_id, artifact_type) like savePurposeStatement's own singleton,
 * since there are three independent slots here, not one. Saving a
 * sitting records a practice for goal-purpose-setting, the same routine
 * the final Statement of Purpose itself belongs to -- a sitting is
 * progress on that one skill, not a separate skill of its own.
 */
export async function savePurposeSitting(sittingNumber: PurposeSittingNumber, content: string): Promise<SaveSittingState> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in to save this." };
  const trimmed = content.trim();
  if (!trimmed) return { error: "Write something before saving." };
  if (!["1", "2", "3"].includes(sittingNumber)) return { error: "Unknown sitting." };

  const admin = createServiceRoleClient();
  const { data: existing } = await admin
    .from("mental_athlete_artifacts")
    .select("id")
    .eq("athlete_id", session.userId)
    .eq("artifact_type", "purpose_sitting")
    .eq("context_label", sittingNumber)
    .maybeSingle<{ id: string }>();

  const { error } = existing
    ? await admin.from("mental_athlete_artifacts").update({ content: trimmed, updated_at: new Date().toISOString() }).eq("id", existing.id)
    : await admin.from("mental_athlete_artifacts").insert({ athlete_id: session.userId, artifact_type: "purpose_sitting", content: trimmed, context_label: sittingNumber });
  if (error) return { error: error.message };

  const assignmentResult = await findOrCreateTodayAssignment(admin, session.userId, "goal-purpose-setting");
  if ("error" in assignmentResult) return { error: assignmentResult.error };
  const practiceResult = await recordPractice(admin, {
    athleteId: session.userId,
    assignmentId: assignmentResult.id,
    routineKey: "goal-purpose-setting",
    completionSource: "action",
  });
  if (practiceResult.error) return { error: practiceResult.error };

  revalidatePath("/mental-training");
  revalidatePath("/mental-training/goal-purpose-setting");
  revalidatePath("/coaching/your-plan");
  return { practiceEventId: practiceResult.practiceEventId };
}

/** Skill 3's trackable action: saving cue words records a practice for self-talk-cue-development. */
export async function saveCueWords(content: string): Promise<SaveArtifactState> {
  return saveArtifactInternal("cue_words", "self-talk-cue-development", content, null);
}

/** Skill 6's trackable action: saving a segment strategy records a practice for segment-strategy. contextLabel names the workout or race it prepares for. */
export async function saveSegmentStrategy(content: string, contextLabel: string | null = null): Promise<SaveArtifactState> {
  return saveArtifactInternal("segment_strategy", "segment-strategy", content, contextLabel);
}

export type AssignRoutineState = { error?: string };

/**
 * A coach assigning a routine to one of their athletes, with an optional
 * cadence (times per week) and an optional note (taxonomy v0.2 section
 * 12's MVP assignment fields). Claims an existing same-day self-assigned
 * row instead of duplicating it, same as Prompt 2.
 */
export async function assignMentalRoutineToAthlete(
  athleteId: string,
  routineKey: string,
  options: { cadencePerWeek?: number | null; coachNote?: string | null } = {},
): Promise<AssignRoutineState> {
  const session = await getAppSession();
  if (!session?.isPrivateCoach) return { error: "Not authorized." };
  if (!isValidRoutineKey(routineKey)) return { error: "Unknown routine." };
  if (options.cadencePerWeek != null && (!Number.isFinite(options.cadencePerWeek) || options.cadencePerWeek <= 0)) {
    return { error: "Cadence must be a positive number." };
  }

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
  const result = await findOrCreateTodayAssignment(admin, athleteId, routineKey, {
    coachId: session.userId,
    cadencePerWeek: options.cadencePerWeek ?? null,
    coachNote: options.coachNote?.trim() || null,
  });
  if ("error" in result) return { error: result.error };

  revalidatePath(`/coaching/athletes/${athleteId}`);
  revalidatePath("/coaching/your-plan");
  revalidatePath("/coaching/roster");
  return {};
}
