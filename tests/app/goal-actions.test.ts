import { afterEach, describe, expect, it, vi } from "vitest";

import { createScriptedSupabaseClient, type ScriptStep } from "./supabase-test-utils";

vi.mock("@/lib/db/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createClient } from "@/lib/db/server";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { getAppSession } from "@/lib/auth/session";
import { updateAthleteGoal } from "@/app/(app)/(protected)/coaching/athletes/[athleteId]/goal-actions";

const COACH_SESSION = { userId: "coach-1", isPrivateCoach: true } as never;
const ATHLETE_ID = "athlete-1";
const GOAL_ID = "goal-1";

const GOAL_BEFORE = { race_name: "St. Jude Rock 'n' Roll Nashville Marathon", distance_m: 42195, goal_time_s: 5700, goal_date: "2027-04-24" };

function formDataWith(fields: Record<string, string>) {
  const fd = new FormData();
  fd.set("athleteId", ATHLETE_ID);
  fd.set("goalId", GOAL_ID);
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

const BASE_FIELDS = { goalRaceName: "St. Jude Rock 'n' Roll Nashville Half Marathon", goalDistanceM: "21097", goalDate: "2027-04-24" };

/** The fixed tail of calls `updateAthleteGoal` makes once the update itself
 * succeeds: the audit log write (service-role), then buildWarning's own
 * "is there a current program to check against" lookup. `noProgramSteps`
 * covers the common case (no current training_phases row, or one with no
 * source_program_id) in one step. */
function noProgramStep(): ScriptStep {
  return { table: "training_phases", result: { data: null, error: null } };
}

describe("updateAthleteGoal", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("requires a private coach session", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    const result = await updateAthleteGoal({}, formDataWith(BASE_FIELDS));
    expect(result.error).toBe("Not authorized.");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("an athlete session (not a coach) is refused", async () => {
    vi.mocked(getAppSession).mockResolvedValue({ userId: "athlete-1", isPrivateCoach: false } as never);
    const result = await updateAthleteGoal({}, formDataWith(BASE_FIELDS));
    expect(result.error).toBe("Not authorized.");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("rejects an invalid distance before writing anything", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client, callLog } = createScriptedSupabaseClient([], "coach-1");
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await updateAthleteGoal({}, formDataWith({ ...BASE_FIELDS, goalDistanceM: "0" }));
    expect(result.error).toBeTruthy();
    expect(callLog).toHaveLength(0);
  });

  it("rejects an unparseable goal time before writing anything", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client, callLog } = createScriptedSupabaseClient([], "coach-1");
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await updateAthleteGoal({}, formDataWith({ ...BASE_FIELDS, goalTimeInput: "not-a-time" }));
    expect(result.error).toBe("Enter the goal time as mm:ss or h:mm:ss.");
    expect(callLog).toHaveLength(0);
  });

  it("an update RLS blocks (no active relationship) comes back as a clear error, not a silent success", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client } = createScriptedSupabaseClient(
      [
        { table: "goals", result: { data: GOAL_BEFORE, error: null } },
        { table: "goals", result: { data: null, error: null } }, // RLS filtered the update to 0 rows
      ],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await updateAthleteGoal({}, formDataWith(BASE_FIELDS));
    expect(result.error).toBe("You don't have an active coaching relationship with this athlete.");
  });

  it("a successful edit with no current program to check against saves cleanly and returns no warning", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "goals", result: { data: GOAL_BEFORE, error: null } },
        {
          table: "goals",
          result: { data: { race_name: BASE_FIELDS.goalRaceName, distance_m: 21097, goal_time_s: null, goal_date: BASE_FIELDS.goalDate }, error: null },
        },
        { table: "profiles", result: { data: { display_name: "Test Athlete" }, error: null } },
        noProgramStep(),
      ],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(client as never);
    const { client: admin } = createScriptedSupabaseClient([{ table: "audit_log", result: { data: null, error: null } }], "coach-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(admin as never);

    const result = await updateAthleteGoal({}, formDataWith({ ...BASE_FIELDS, goalTimeInput: "" }));

    expect(result.error).toBeUndefined();
    expect(result.success).toBe(true);
    expect(result.warning).toBeUndefined();

    const updateCall = callLog.find((c) => c.table === "goals" && c.calls.some((call) => call.method === "update"));
    const update = updateCall?.calls.find((call) => call.method === "update");
    expect(update?.args[0]).toEqual({ race_name: BASE_FIELDS.goalRaceName, distance_m: 21097, goal_time_s: null, goal_date: BASE_FIELDS.goalDate });
  });

  it("logs an audit_log entry with before/after on every successful edit", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client } = createScriptedSupabaseClient(
      [
        { table: "goals", result: { data: GOAL_BEFORE, error: null } },
        {
          table: "goals",
          result: { data: { race_name: BASE_FIELDS.goalRaceName, distance_m: 21097, goal_time_s: null, goal_date: BASE_FIELDS.goalDate }, error: null },
        },
        { table: "profiles", result: { data: { display_name: "Test Athlete" }, error: null } },
        noProgramStep(),
      ],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(client as never);
    const { client: admin, callLog: adminCallLog } = createScriptedSupabaseClient(
      [{ table: "audit_log", result: { data: null, error: null } }],
      "coach-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(admin as never);

    await updateAthleteGoal({}, formDataWith({ ...BASE_FIELDS, goalTimeInput: "" }));

    const insertCall = adminCallLog[0].calls.find((c) => c.method === "insert");
    expect(insertCall?.args[0]).toMatchObject({
      actor_id: "coach-1",
      action: "goal_edited",
      entity_type: "goals",
      entity_id: GOAL_ID,
      metadata: { athlete_id: ATHLETE_ID, before: GOAL_BEFORE },
    });
  });

  it("flags a goal/program distance mismatch as a warning, never blocking the save", async () => {
    vi.mocked(getAppSession).mockResolvedValue(COACH_SESSION);
    const { client } = createScriptedSupabaseClient(
      [
        { table: "goals", result: { data: GOAL_BEFORE, error: null } },
        {
          table: "goals",
          result: { data: { race_name: BASE_FIELDS.goalRaceName, distance_m: 21097, goal_time_s: null, goal_date: BASE_FIELDS.goalDate }, error: null },
        },
        { table: "profiles", result: { data: { display_name: "Test Athlete" }, error: null } },
        { table: "training_phases", result: { data: { source_program_id: "program-1" }, error: null } },
        { table: "training_programs", result: { data: { event_distance: "marathon" }, error: null } },
      ],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(client as never);
    const { client: admin } = createScriptedSupabaseClient([{ table: "audit_log", result: { data: null, error: null } }], "coach-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(admin as never);

    const result = await updateAthleteGoal({}, formDataWith({ ...BASE_FIELDS, goalTimeInput: "" }));

    expect(result.success).toBe(true);
    expect(result.warning).toContain("Half Marathon");
    expect(result.warning).toContain("but this program builds toward Marathon");
  });
});
