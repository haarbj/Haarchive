import { afterEach, describe, expect, it, vi } from "vitest";

import { createScriptedSupabaseClient } from "./supabase-test-utils";

// Every mental-training table (the Prompt 1 pair plus the practice-events
// pair added in this build) is deny-all RLS -- every athlete-facing
// function here goes through createServiceRoleClient() alone, mirroring
// publish-workouts-action.test.ts's own mocking shape. The coach-facing
// functions additionally check a real coach_athletes relationship via the
// session-scoped client (@/lib/db/server), so both clients are mocked.

vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("@/lib/db/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// Prompt 6 (S-V01a): every mutation in actions.ts now checks
// isViewingAsAthlete before writing anything -- mocked false by default,
// same as season-goal-actions.test.ts's own precedent for this guard, so
// existing tests exercise the real write path unless a test explicitly
// opts into "viewing as" by overriding this mock.
vi.mock("@/lib/private-coaching/view-as", () => ({
  isViewingAsAthlete: vi.fn().mockResolvedValue(false),
  resolveViewAsState: vi.fn().mockResolvedValue(null),
  VIEW_AS_REFUSAL: "Viewing as an athlete is read-only. Exit view-as to do this.",
}));

import { createServiceRoleClient } from "@/lib/db/service-role";
import { createClient } from "@/lib/db/server";
import { getAppSession } from "@/lib/auth/session";
import { isViewingAsAthlete } from "@/lib/private-coaching/view-as";
import {
  assignMentalRoutineToAthlete,
  completeMentalRoutine,
  loadAthleteMentalPracticeHistory,
  loadAthleteMentalRoutineAssignments,
  loadMentalRoutineStatuses,
  saveCueWords,
  saveMentalPracticeReflection,
  savePurposeStatement,
  saveSegmentStrategy,
  unassignMentalRoutineFromAthlete,
} from "@/app/(app)/(protected)/mental-training/actions";
import { MENTAL_ROUTINES } from "@/lib/mental-training/routines";

afterEach(() => {
  vi.clearAllMocks();
});

const ATHLETE_SESSION = { userId: "athlete-1" } as never;
const COACH_SESSION = { userId: "coach-1", isPrivateCoach: true } as never;

describe("completeMentalRoutine", () => {
  it("refuses an unknown routine key without touching the database", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient([], "athlete-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("not-a-real-routine");

    expect(result.error).toBe("Unknown routine.");
    expect(callLog).toEqual([]);
  });

  it("refuses when nobody is signed in", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    const { client, callLog } = createScriptedSupabaseClient([], null);
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("goal-purpose-setting");

    expect(result.error).toBe("Sign in to mark a routine complete.");
    expect(callLog).toEqual([]);
  });

  it("auto-creates a self-assignment, records a practice event with source 'button', and upserts the completion pointer", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: { id: "assignment-1" }, error: null } },
        { table: "mental_routine_practices", result: { data: { id: "practice-1" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("goal-purpose-setting");

    expect(result.error).toBeUndefined();
    expect(result.practiceEventId).toBe("practice-1");
    expect(callLog.map((c) => c.table)).toEqual([
      "mental_routine_assignments",
      "mental_routine_assignments",
      "mental_routine_practices",
      "mental_routine_completions",
    ]);

    const assignmentInsert = callLog[1].calls.find((c) => c.method === "insert");
    expect(assignmentInsert?.args[0]).toMatchObject({ athlete_id: "athlete-1", routine_key: "goal-purpose-setting" });
    expect(assignmentInsert?.args[0]).not.toHaveProperty("coach_id");

    const practiceInsert = callLog[2].calls.find((c) => c.method === "insert");
    expect(practiceInsert?.args[0]).toMatchObject({ assignment_id: "assignment-1", routine_key: "goal-purpose-setting", completion_source: "button", routine_version: "1" });

    const completionUpsert = callLog[3].calls.find((c) => c.method === "upsert");
    expect(completionUpsert?.args[0]).toMatchObject({ assignment_id: "assignment-1", athlete_id: "athlete-1", latest_practice_event_id: "practice-1" });
    expect(completionUpsert?.args[1]).toEqual({ onConflict: "assignment_id" });
  });

  it("reuses today's existing assignment instead of creating a duplicate -- a second practice the same day upserts, not re-creates", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: { id: "assignment-existing" }, error: null } },
        { table: "mental_routine_practices", result: { data: { id: "practice-2" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("visualization-practice");

    expect(result.error).toBeUndefined();
    expect(callLog.map((c) => c.table)).toEqual(["mental_routine_assignments", "mental_routine_practices", "mental_routine_completions"]);
  });

  it("surfaces an insert error instead of silently proceeding", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: null, error: { message: "insert failed" } } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("goal-purpose-setting");

    expect(result.error).toBe("insert failed");
  });

  // Prompt 6 (S-V01a): the earlier bug recorded a View-as practice on the
  // coach's own athlete record instead of the viewed athlete's, because
  // only the client disabled the button. This asserts the server-side
  // refusal directly, independent of any UI state.
  it("refuses unconditionally while viewing as an athlete, touching no table at all", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    vi.mocked(isViewingAsAthlete).mockResolvedValueOnce(true);
    const { client, callLog } = createScriptedSupabaseClient([], "coach-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("goal-purpose-setting");

    expect(result.error).toBe("Viewing as an athlete is read-only. Exit view-as to do this.");
    expect(callLog).toEqual([]);
  });
});

describe("artifact-save actions (savePurposeStatement, saveCueWords, saveSegmentStrategy)", () => {
  it("refuses empty content without touching the database", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient([], "athlete-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await savePurposeStatement("   ");

    expect(result.error).toBe("Write something before saving.");
    expect(callLog).toEqual([]);
  });

  it("savePurposeStatement inserts a new one-per-athlete artifact when none exists yet, then records a practice for goal-purpose-setting", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_athlete_artifacts", result: { data: null, error: null } },
        { table: "mental_athlete_artifacts", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: { id: "assignment-1" }, error: null } },
        { table: "mental_routine_practices", result: { data: { id: "practice-1" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await savePurposeStatement("Because it has to be me.", "Spring block");

    expect(result.error).toBeUndefined();
    expect(callLog.map((c) => c.table)).toEqual([
      "mental_athlete_artifacts",
      "mental_athlete_artifacts",
      "mental_routine_assignments",
      "mental_routine_practices",
      "mental_routine_completions",
    ]);
    const insert = callLog[1].calls.find((c) => c.method === "insert");
    expect(insert?.args[0]).toMatchObject({ athlete_id: "athlete-1", artifact_type: "purpose_statement", content: "Because it has to be me.", context_label: "Spring block" });

    const practiceInsert = callLog[3].calls.find((c) => c.method === "insert");
    expect(practiceInsert?.args[0]).toMatchObject({ routine_key: "goal-purpose-setting", completion_source: "action" });
  });

  it("savePurposeStatement updates the existing row in place (never a second row) when a purpose statement already exists", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_athlete_artifacts", result: { data: { id: "artifact-1" }, error: null } },
        { table: "mental_athlete_artifacts", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: { id: "assignment-1" }, error: null } },
        { table: "mental_routine_practices", result: { data: { id: "practice-1" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await savePurposeStatement("A revised reason.");

    expect(result.error).toBeUndefined();
    const update = callLog[1].calls.find((c) => c.method === "update");
    expect(update?.args[0]).toMatchObject({ content: "A revised reason." });
    expect(callLog[1].calls.some((c) => c.method === "insert")).toBe(false);
  });

  it("saveCueWords inserts a new artifact row (cue_words allows more than one) and records a practice for self-talk-cue-development", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_athlete_artifacts", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: { id: "assignment-1" }, error: null } },
        { table: "mental_routine_practices", result: { data: { id: "practice-1" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    await saveCueWords("smooth, strong, finish");

    const insert = callLog[0].calls.find((c) => c.method === "insert");
    expect(insert?.args[0]).toMatchObject({ athlete_id: "athlete-1", artifact_type: "cue_words", content: "smooth, strong, finish" });
    const practiceInsert = callLog[2].calls.find((c) => c.method === "insert");
    expect(practiceInsert?.args[0]).toMatchObject({ routine_key: "self-talk-cue-development" });
  });

  it("saveSegmentStrategy records a practice for segment-strategy", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_athlete_artifacts", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: { id: "assignment-1" }, error: null } },
        { table: "mental_routine_practices", result: { data: { id: "practice-1" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    await saveSegmentStrategy("Early: patience. Late: cue words.", "20-miler");

    const practiceInsert = callLog[2].calls.find((c) => c.method === "insert");
    expect(practiceInsert?.args[0]).toMatchObject({ routine_key: "segment-strategy" });
  });
});

describe("saveMentalPracticeReflection", () => {
  it("refuses when the practice's own assignment doesn't belong to the caller", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_practices", result: { data: { id: "practice-1", assignment_id: "assignment-1" }, error: null } },
        { table: "mental_routine_assignments", result: { data: { athlete_id: "someone-else" }, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await saveMentalPracticeReflection("practice-1", { usedInRun: true, reflectionText: "felt good" });

    expect(result.error).toBe("Not authorized.");
  });

  it("saves usedInRun and reflectionText onto the practice row once ownership checks out", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_practices", result: { data: { id: "practice-1", assignment_id: "assignment-1" }, error: null } },
        { table: "mental_routine_assignments", result: { data: { athlete_id: "athlete-1" }, error: null } },
        { table: "mental_routine_practices", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await saveMentalPracticeReflection("practice-1", { usedInRun: true, reflectionText: "Used my cue word at mile 20." });

    expect(result.error).toBeUndefined();
    const update = callLog[2].calls.find((c) => c.method === "update");
    expect(update?.args[0]).toEqual({ used_in_run: true, reflection_text: "Used my cue word at mile 20." });
  });
});

describe("assignMentalRoutineToAthlete", () => {
  it("refuses a non-coach session without touching the database", async () => {
    vi.mocked(getAppSession).mockResolvedValue({ userId: "athlete-1", isPrivateCoach: false } as never);
    const { client, callLog } = createScriptedSupabaseClient([], "athlete-1");
    vi.mocked(createClient).mockResolvedValue(client as never);
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await assignMentalRoutineToAthlete("athlete-1", "goal-purpose-setting");

    expect(result.error).toBe("Not authorized.");
    expect(callLog).toEqual([]);
  });

  it("refuses an unknown routine key", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client, callLog } = createScriptedSupabaseClient([], "coach-1");
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await assignMentalRoutineToAthlete("athlete-1", "not-a-real-routine");

    expect(result.error).toBe("Unknown routine.");
    expect(callLog).toEqual([]);
  });

  it("refuses a non-positive cadence", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client, callLog } = createScriptedSupabaseClient([], "coach-1");
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await assignMentalRoutineToAthlete("athlete-1", "goal-purpose-setting", { cadencePerWeek: 0 });

    expect(result.error).toBe("Cadence must be a positive number.");
    expect(callLog).toEqual([]);
  });

  it("refuses when the coach doesn't actually coach this athlete", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient, callLog: sessionCallLog } = createScriptedSupabaseClient(
      [{ table: "coach_athletes", result: { data: null, error: null } }],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient, callLog: adminCallLog } = createScriptedSupabaseClient([], "coach-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const result = await assignMentalRoutineToAthlete("someone-elses-athlete", "goal-purpose-setting");

    expect(result.error).toBe("You don't coach this athlete.");
    expect(sessionCallLog.map((c) => c.table)).toEqual(["coach_athletes"]);
    expect(adminCallLog).toEqual([]);
  });

  it("creates a new coach-assigned row with cadence and a coach note when nothing is scheduled today", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: { id: "rel-1" }, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient, callLog: adminCallLog } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: { id: "assignment-new" }, error: null } },
      ],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const result = await assignMentalRoutineToAthlete("athlete-1", "visualization-practice", { cadencePerWeek: 2, coachNote: "Focus on the coping imagery." });

    expect(result.error).toBeUndefined();
    const insertCall = adminCallLog[1].calls.find((c) => c.method === "insert");
    expect(insertCall?.args[0]).toMatchObject({ athlete_id: "athlete-1", routine_key: "visualization-practice", coach_id: "coach-1", cadence_per_week: 2, coach_note: "Focus on the coping imagery." });
  });

  it("claims an existing same-day assignment (self- or coach-assigned) instead of creating a second row, and updates its cadence/note", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: { id: "rel-1" }, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient, callLog: adminCallLog } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: { id: "assignment-self", coach_id: null }, error: null } },
        { table: "mental_routine_assignments", result: { data: null, error: null } },
      ],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const result = await assignMentalRoutineToAthlete("athlete-1", "visualization-practice", { cadencePerWeek: 3 });

    expect(result.error).toBeUndefined();
    expect(adminCallLog).toHaveLength(2);
    const updateCall = adminCallLog[1].calls.find((c) => c.method === "update");
    expect(updateCall?.args[0]).toEqual({ coach_id: "coach-1", cadence_per_week: 3, coach_note: null });
    expect(adminCallLog[1].calls.some((c) => c.method === "insert")).toBe(false);
  });
});

describe("unassignMentalRoutineFromAthlete", () => {
  it("refuses a non-coach session without touching the database", async () => {
    vi.mocked(getAppSession).mockResolvedValue({ userId: "athlete-1", isPrivateCoach: false } as never);
    const { client, callLog } = createScriptedSupabaseClient([], "athlete-1");
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await unassignMentalRoutineFromAthlete("athlete-1", "visualization-practice");

    expect(result.error).toBe("Not authorized.");
    expect(callLog).toEqual([]);
  });

  it("refuses when the coach doesn't actually coach this athlete", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient, callLog: sessionCallLog } = createScriptedSupabaseClient(
      [{ table: "coach_athletes", result: { data: null, error: null } }],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient, callLog: adminCallLog } = createScriptedSupabaseClient([], "coach-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const result = await unassignMentalRoutineFromAthlete("someone-elses-athlete", "visualization-practice");

    expect(result.error).toBe("You don't coach this athlete.");
    expect(sessionCallLog.map((c) => c.table)).toEqual(["coach_athletes"]);
    expect(adminCallLog).toEqual([]);
  });

  it("is a no-op when nothing is coach-assigned for this routine", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: { id: "rel-1" }, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient, callLog: adminCallLog } = createScriptedSupabaseClient(
      [{ table: "mental_routine_assignments", result: { data: [], error: null } }],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const result = await unassignMentalRoutineFromAthlete("athlete-1", "visualization-practice");

    expect(result.error).toBeUndefined();
    expect(adminCallLog.map((c) => c.table)).toEqual(["mental_routine_assignments"]);
  });

  // The practice-event-preservation principle, directly: a coach-assigned
  // row with no practice history yet is deleted outright (nothing
  // depends on it); a row that already has history is kept and only its
  // coach fields are cleared, since mental_routine_practices/completions
  // reference assignments with ON DELETE CASCADE and deleting that row
  // would silently destroy the athlete's recorded history.
  it("deletes a never-practiced assignment outright, and soft-unassigns (clears coach fields on) one with practice history, never deleting either row that has one", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: { id: "rel-1" }, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient, callLog: adminCallLog } = createScriptedSupabaseClient(
      [
        {
          table: "mental_routine_assignments",
          result: {
            data: [{ id: "assignment-no-history" }, { id: "assignment-with-history" }],
            error: null,
          },
        },
        { table: "mental_routine_practices", result: { data: [{ assignment_id: "assignment-with-history" }], error: null } },
        { table: "mental_routine_assignments", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: null, error: null } },
      ],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const result = await unassignMentalRoutineFromAthlete("athlete-1", "visualization-practice");

    expect(result.error).toBeUndefined();
    expect(adminCallLog.map((c) => c.table)).toEqual([
      "mental_routine_assignments",
      "mental_routine_practices",
      "mental_routine_assignments",
      "mental_routine_assignments",
    ]);

    const deleteCall = adminCallLog[2].calls.find((c) => c.method === "delete");
    expect(deleteCall).toBeDefined();
    const deleteInCall = adminCallLog[2].calls.find((c) => c.method === "in");
    expect(deleteInCall?.args[1]).toEqual(["assignment-no-history"]);

    const updateCall = adminCallLog[3].calls.find((c) => c.method === "update");
    expect(updateCall?.args[0]).toEqual({ coach_id: null, cadence_per_week: null, coach_note: null });
    const updateInCall = adminCallLog[3].calls.find((c) => c.method === "in");
    expect(updateInCall?.args[1]).toEqual(["assignment-with-history"]);
  });
});

describe("loadMentalRoutineStatuses", () => {
  it("reports all nine routines as unassigned and unpracticed when the athlete has no assignments at all", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client } = createScriptedSupabaseClient([{ table: "mental_routine_assignments", result: { data: [], error: null } }], "athlete-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();

    expect(statuses).toHaveLength(MENTAL_ROUTINES.length);
    expect(statuses.every((s) => s.lastCompletedAt === null && s.assignedByCoachName === null && s.cadencePerWeek === null)).toBe(true);
  });

  it("names the assigning coach and carries cadence/coach_note for a coach-assigned routine", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        {
          table: "mental_routine_assignments",
          result: {
            data: [{ id: "assignment-1", routine_key: "goal-purpose-setting", coach_id: "coach-1", created_at: "2026-11-01T00:00:00Z", cadence_per_week: 2, coach_note: "Keep it short." }],
            error: null,
          },
        },
        { table: "profiles", result: { data: [{ id: "coach-1", display_name: "Coach Haar" }], error: null } },
        { table: "mental_routine_completions", result: { data: [], error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();

    const goalSetting = statuses.find((s) => s.routineKey === "goal-purpose-setting")!;
    expect(goalSetting.assignedByCoachName).toBe("Coach Haar");
    expect(goalSetting.cadencePerWeek).toBe(2);
    expect(goalSetting.coachNote).toBe("Keep it short.");
    expect(callLog.map((c) => c.table)).toEqual(["mental_routine_assignments", "profiles", "mental_routine_completions"]);
  });

  it("reads last_practiced_at from the completions pointer, not completed_at", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: [{ id: "assignment-1", routine_key: "visualization-practice", coach_id: null, created_at: "2026-11-01T00:00:00Z" }], error: null } },
        { table: "mental_routine_completions", result: { data: [{ assignment_id: "assignment-1", last_practiced_at: "2026-11-17T00:00:00Z" }], error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();
    expect(statuses.find((s) => s.routineKey === "visualization-practice")?.lastCompletedAt).toBe("2026-11-17T00:00:00Z");
  });

  it("returns every routine as never-done without querying the database when nobody is signed in", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    const { client, callLog } = createScriptedSupabaseClient([], null);
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();

    expect(callLog).toEqual([]);
    expect(statuses).toHaveLength(MENTAL_ROUTINES.length);
  });
});

describe("loadAthleteMentalRoutineAssignments / loadAthleteMentalPracticeHistory", () => {
  it("return nothing for a non-coach session", async () => {
    vi.mocked(getAppSession).mockResolvedValue({ userId: "athlete-1", isPrivateCoach: false } as never);
    expect(await loadAthleteMentalRoutineAssignments("athlete-1")).toEqual([]);
    expect(await loadAthleteMentalPracticeHistory("athlete-1")).toEqual([]);
  });

  it("return nothing when the coach doesn't actually coach this athlete", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: null, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(client as never);

    expect(await loadAthleteMentalRoutineAssignments("someone-elses-athlete")).toEqual([]);
  });

  it("returns the full practice history, newest first, once the relationship checks out", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: { id: "rel-1" }, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: [{ id: "assignment-1", routine_key: "visualization-practice" }], error: null } },
        {
          table: "mental_routine_practices",
          result: {
            data: [
              { assignment_id: "assignment-1", practiced_at: "2026-11-17T00:00:00Z", completion_source: "button", used_in_run: true, reflection_text: null },
              { assignment_id: "assignment-1", practiced_at: "2026-11-10T00:00:00Z", completion_source: "button", used_in_run: null, reflection_text: null },
            ],
            error: null,
          },
        },
      ],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const history = await loadAthleteMentalPracticeHistory("athlete-1");

    expect(history).toEqual([
      { routineKey: "visualization-practice", practicedAt: "2026-11-17T00:00:00Z", completionSource: "button", usedInRun: true, reflectionText: null },
      { routineKey: "visualization-practice", practicedAt: "2026-11-10T00:00:00Z", completionSource: "button", usedInRun: null, reflectionText: null },
    ]);
  });
});
