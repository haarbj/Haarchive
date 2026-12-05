import { afterEach, describe, expect, it, vi } from "vitest";

import { createScriptedSupabaseClient } from "../../app/supabase-test-utils";

// status.ts has no session check of its own (every caller authorizes) --
// these tests exercise the actual query/aggregation logic directly,
// mocking only the service-role client, same shape as the Server Action
// tests.

vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));

import { createServiceRoleClient } from "@/lib/db/service-role";
import { loadMentalArtifactsForAthlete, loadWeeklyMentalProgressForRoster } from "@/lib/mental-training/status";

afterEach(() => {
  vi.clearAllMocks();
});

describe("loadWeeklyMentalProgressForRoster", () => {
  it("returns an empty map and makes no queries for an empty roster", async () => {
    const result = await loadWeeklyMentalProgressForRoster([]);
    expect(result.size).toBe(0);
  });

  it("counts only practices that fall within the current week, never a destructive reset -- a practice from last week doesn't count, one from today does", async () => {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const lastWeekIso = new Date(now.getTime() - 10 * 86_400_000).toISOString().slice(0, 10);

    const { client } = createScriptedSupabaseClient(
      [
        {
          table: "mental_routine_assignments",
          result: {
            data: [{ id: "assignment-1", athlete_id: "athlete-1", routine_key: "visualization-practice", coach_id: "coach-1", created_at: "2026-11-01T00:00:00Z", cadence_per_week: 2 }],
            error: null,
          },
        },
        {
          table: "mental_routine_practices",
          result: {
            data: [
              { assignment_id: "assignment-1", practiced_at: `${todayIso}T08:00:00Z` },
              { assignment_id: "assignment-1", practiced_at: `${lastWeekIso}T08:00:00Z` },
            ],
            error: null,
          },
        },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await loadWeeklyMentalProgressForRoster(["athlete-1"]);
    const progress = result.get("athlete-1")!;
    expect(progress).toHaveLength(1);
    expect(progress[0]).toMatchObject({ routineKey: "visualization-practice", cadencePerWeek: 2, practicedThisWeek: 1 });
  });

  it("only ever includes coach-assigned routines -- a self-chosen routine never appears on the roster", async () => {
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "mental_routine_assignments", result: { data: [], error: null } }],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await loadWeeklyMentalProgressForRoster(["athlete-1"]);

    expect(result.size).toBe(0);
    const notIsCall = callLog[0].calls.find((c) => c.method === "not");
    expect(notIsCall?.args).toEqual(["coach_id", "is", null]);
  });
});

describe("loadMentalArtifactsForAthlete", () => {
  it("returns null for every artifact type when the athlete has saved nothing", async () => {
    const { client } = createScriptedSupabaseClient([{ table: "mental_athlete_artifacts", result: { data: [], error: null } }], "athlete-1");
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const artifacts = await loadMentalArtifactsForAthlete("athlete-1");
    expect(artifacts).toEqual({ purpose_statement: null, cue_words: null, segment_strategy: null });
  });

  it("keeps only the most recent row per artifact type -- cue_words/segment_strategy allow more than one row", async () => {
    const { client } = createScriptedSupabaseClient(
      [
        {
          table: "mental_athlete_artifacts",
          result: {
            data: [
              { artifact_type: "cue_words", content: "newest", context_label: null, updated_at: "2026-11-17T00:00:00Z" },
              { artifact_type: "cue_words", content: "oldest", context_label: null, updated_at: "2026-11-01T00:00:00Z" },
              { artifact_type: "purpose_statement", content: "my why", context_label: "Spring block", updated_at: "2026-11-05T00:00:00Z" },
            ],
            error: null,
          },
        },
      ],
      "athlete-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const artifacts = await loadMentalArtifactsForAthlete("athlete-1");
    expect(artifacts.cue_words?.content).toBe("newest");
    expect(artifacts.purpose_statement).toEqual({ artifactType: "purpose_statement", content: "my why", contextLabel: "Spring block", updatedAt: "2026-11-05T00:00:00Z" });
    expect(artifacts.segment_strategy).toBeNull();
  });
});
