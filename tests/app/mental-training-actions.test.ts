import { afterEach, describe, expect, it, vi } from "vitest";

import { createScriptedSupabaseClient } from "./supabase-test-utils";

// Both mental_routine_assignments/mental_routine_completions tables are
// deny-all RLS (see the migration) -- createServiceRoleClient() is the
// only client these actions ever use, so this mirrors
// publish-workouts-action.test.ts's own mocking shape exactly, just
// against service-role instead of the session-scoped client.

vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createServiceRoleClient } from "@/lib/db/service-role";
import { getAppSession } from "@/lib/auth/session";
import { completeMentalRoutine, loadMentalRoutineStatuses } from "@/app/(app)/(protected)/mental-training/actions";

afterEach(() => {
  vi.clearAllMocks();
});

const ATHLETE_SESSION = { userId: "athlete-1" } as never;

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
      { routineKey: "goal-purpose-setting", lastCompletedAt: null },
      { routineKey: "visualization-practice", lastCompletedAt: null },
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
              { id: "assignment-1", routine_key: "goal-purpose-setting" },
              { id: "assignment-2", routine_key: "visualization-practice" },
              { id: "assignment-3", routine_key: "visualization-practice" },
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
      { routineKey: "goal-purpose-setting", lastCompletedAt: "2026-11-01T00:00:00Z" },
      { routineKey: "visualization-practice", lastCompletedAt: "2026-11-17T00:00:00Z" },
    ]);
  });

  it("returns every routine as never-done without querying the database when nobody is signed in", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    const { client, callLog } = createScriptedSupabaseClient([], null);
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const statuses = await loadMentalRoutineStatuses();

    expect(callLog).toEqual([]);
    expect(statuses.every((s) => s.lastCompletedAt === null)).toBe(true);
  });
});
