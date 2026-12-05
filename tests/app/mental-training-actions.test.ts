import { afterEach, describe, expect, it, vi } from "vitest";

import { createScriptedSupabaseClient } from "./supabase-test-utils";

// Both mental_routine_assignments/mental_routine_completions tables are
// deny-all RLS (see the migration) -- every athlete-facing function here
// goes through createServiceRoleClient() alone, mirroring
// publish-workouts-action.test.ts's own mocking shape. The coach-facing
// functions (assignMentalRoutineToAthlete, loadAthleteMentalRoutineAssignments)
// additionally check a real coach_athletes relationship via the session-
// scoped client (@/lib/db/server), so both clients are mocked here.

vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("@/lib/db/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createServiceRoleClient } from "@/lib/db/service-role";
import { createClient } from "@/lib/db/server";
import { getAppSession } from "@/lib/auth/session";
import {
  assignMentalRoutineToAthlete,
  completeMentalRoutine,
  loadAthleteMentalRoutineAssignments,
  loadMentalRoutineStatuses,
} from "@/app/(app)/(protected)/mental-training/actions";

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

  it("auto-creates a self-assignment (coach_id-less) when none exists yet for today, then records the completion against it -- decision 2's self-assigned-completion flow", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: null, error: null } },
        { table: "mental_routine_assignments", result: { data: { id: "assignment-1" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("goal-purpose-setting");

    expect(result.error).toBeUndefined();
    expect(callLog.map((c) => c.table)).toEqual([
      "mental_routine_assignments",
      "mental_routine_assignments",
      "mental_routine_completions",
    ]);

    const insertCall = callLog[1].calls.find((c) => c.method === "insert");
    expect(insertCall?.args[0]).toMatchObject({ athlete_id: "athlete-1", routine_key: "goal-purpose-setting" });
    // coach_id is never set by this self-serve flow -- a coach assignment
    // UI (Prompt 2) is the only thing that ever sets it.
    expect(insertCall?.args[0]).not.toHaveProperty("coach_id");

    const upsertCall = callLog[2].calls.find((c) => c.method === "upsert");
    expect(upsertCall?.args[0]).toMatchObject({ assignment_id: "assignment-1", athlete_id: "athlete-1" });
    expect(upsertCall?.args[1]).toEqual({ onConflict: "assignment_id" });
  });

  it("reuses today's existing assignment instead of creating a duplicate -- a second mark-complete on the same day upserts, not re-creates", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "mental_routine_assignments", result: { data: { id: "assignment-existing" }, error: null } },
        { table: "mental_routine_completions", result: { data: null, error: null } },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await completeMentalRoutine("visualization-practice");

    expect(result.error).toBeUndefined();
    expect(callLog.map((c) => c.table)).toEqual(["mental_routine_assignments", "mental_routine_completions"]);
    const upsertCall = callLog[1].calls.find((c) => c.method === "upsert");
    expect(upsertCall?.args[0]).toMatchObject({ assignment_id: "assignment-existing" });
  });

  it("surfaces an insert error instead of silently proceeding to write a completion", async () => {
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
});

describe("loadMentalRoutineStatuses", () => {
  it("reports null for every routine when the athlete has no assignments at all", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client } = createScriptedSupabaseClient([{ table: "mental_routine_assignments", result: { data: [], error: null } }], "athlete-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();

    expect(statuses).toEqual([
      { routineKey: "goal-purpose-setting", lastCompletedAt: null, assignedByCoachName: null },
      { routineKey: "visualization-practice", lastCompletedAt: null, assignedByCoachName: null },
    ]);
  });

  it("maps each completion back to its routine via the assignment it belongs to, keeping the latest completed_at per routine", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client } = createScriptedSupabaseClient(
      [
        {
          table: "mental_routine_assignments",
          result: {
            data: [
              { id: "assignment-1", routine_key: "goal-purpose-setting", coach_id: null, created_at: "2026-11-01T00:00:00Z" },
              { id: "assignment-2", routine_key: "visualization-practice", coach_id: null, created_at: "2026-11-10T00:00:00Z" },
              { id: "assignment-3", routine_key: "visualization-practice", coach_id: null, created_at: "2026-11-17T00:00:00Z" },
            ],
            error: null,
          },
        },
        {
          table: "mental_routine_completions",
          result: {
            data: [
              { assignment_id: "assignment-1", completed_at: "2026-11-01T00:00:00Z" },
              { assignment_id: "assignment-2", completed_at: "2026-11-10T00:00:00Z" },
              { assignment_id: "assignment-3", completed_at: "2026-11-17T00:00:00Z" },
            ],
            error: null,
          },
        },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();

    expect(statuses).toEqual([
      { routineKey: "goal-purpose-setting", lastCompletedAt: "2026-11-01T00:00:00Z", assignedByCoachName: null },
      { routineKey: "visualization-practice", lastCompletedAt: "2026-11-17T00:00:00Z", assignedByCoachName: null },
    ]);
  });

  it("names the assigning coach for a coach-assigned routine, and never queries profiles for a self-only routine", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ATHLETE_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        {
          table: "mental_routine_assignments",
          result: {
            data: [
              { id: "assignment-1", routine_key: "goal-purpose-setting", coach_id: "coach-1", created_at: "2026-11-01T00:00:00Z" },
              { id: "assignment-2", routine_key: "visualization-practice", coach_id: null, created_at: "2026-11-10T00:00:00Z" },
            ],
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

    expect(statuses).toEqual([
      { routineKey: "goal-purpose-setting", lastCompletedAt: null, assignedByCoachName: "Coach Haar" },
      { routineKey: "visualization-practice", lastCompletedAt: null, assignedByCoachName: null },
    ]);
    expect(callLog.map((c) => c.table)).toEqual(["mental_routine_assignments", "profiles", "mental_routine_completions"]);
  });

  it("returns every routine as never-done without querying the database when nobody is signed in", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    const { client, callLog } = createScriptedSupabaseClient([], null);
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();

    expect(callLog).toEqual([]);
    expect(statuses.every((s) => s.lastCompletedAt === null && s.assignedByCoachName === null)).toBe(true);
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
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await assignMentalRoutineToAthlete("athlete-1", "not-a-real-routine");

    expect(result.error).toBe("Unknown routine.");
    expect(callLog).toEqual([]);
  });

  it("refuses when the coach doesn't actually coach this athlete, and never writes the assignment", async () => {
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

  it("creates a new coach-assigned row when the athlete has nothing scheduled today for this routine", async () => {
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

    const result = await assignMentalRoutineToAthlete("athlete-1", "visualization-practice");

    expect(result.error).toBeUndefined();
    const insertCall = adminCallLog[1].calls.find((c) => c.method === "insert");
    expect(insertCall?.args[0]).toMatchObject({ athlete_id: "athlete-1", routine_key: "visualization-practice", coach_id: "coach-1" });
  });

  it("claims an existing self-assigned row for today instead of creating a second one for the same athlete/routine/day", async () => {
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

    const result = await assignMentalRoutineToAthlete("athlete-1", "visualization-practice");

    expect(result.error).toBeUndefined();
    // Exactly two calls to the table: the lookup, then an UPDATE (never a
    // second INSERT) -- no duplicate row for the same athlete/routine/day.
    expect(adminCallLog).toHaveLength(2);
    const updateCall = adminCallLog[1].calls.find((c) => c.method === "update");
    expect(updateCall?.args[0]).toEqual({ coach_id: "coach-1" });
    expect(adminCallLog[1].calls.some((c) => c.method === "insert")).toBe(false);
  });

  it("does not re-claim a row already assigned by this same coach -- no redundant update", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: { id: "rel-1" }, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient, callLog: adminCallLog } = createScriptedSupabaseClient(
      [{ table: "mental_routine_assignments", result: { data: { id: "assignment-1", coach_id: "coach-1" }, error: null } }],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const result = await assignMentalRoutineToAthlete("athlete-1", "goal-purpose-setting");

    expect(result.error).toBeUndefined();
    expect(adminCallLog).toHaveLength(1);
  });
});

describe("loadAthleteMentalRoutineAssignments", () => {
  it("returns nothing for a non-coach session", async () => {
    vi.mocked(getAppSession).mockResolvedValue({ userId: "athlete-1", isPrivateCoach: false } as never);
    const statuses = await loadAthleteMentalRoutineAssignments("athlete-1");
    expect(statuses).toEqual([]);
  });

  it("returns nothing when the coach doesn't actually coach this athlete", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: null, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(client as never);

    const statuses = await loadAthleteMentalRoutineAssignments("someone-elses-athlete");
    expect(statuses).toEqual([]);
  });

  it("returns real assignment/completion status once the relationship checks out", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client: sessionClient } = createScriptedSupabaseClient([{ table: "coach_athletes", result: { data: { id: "rel-1" }, error: null } }], "coach-1");
    vi.mocked(createClient).mockResolvedValue(sessionClient as never);
    const { client: adminClient } = createScriptedSupabaseClient(
      [
        {
          table: "mental_routine_assignments",
          result: { data: [{ id: "assignment-1", routine_key: "goal-purpose-setting", coach_id: "coach-1", created_at: "2026-11-01T00:00:00Z" }], error: null },
        },
        { table: "profiles", result: { data: [{ id: "coach-1", display_name: "Coach Haar" }], error: null } },
        { table: "mental_routine_completions", result: { data: [], error: null } },
      ],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(adminClient as never);

    const statuses = await loadAthleteMentalRoutineAssignments("athlete-1");

    expect(statuses).toEqual([
      { routineKey: "goal-purpose-setting", lastCompletedAt: null, assignedByCoachName: "Coach Haar" },
      { routineKey: "visualization-practice", lastCompletedAt: null, assignedByCoachName: null },
    ]);
  });
});
