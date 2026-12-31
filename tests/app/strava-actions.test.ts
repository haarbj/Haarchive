import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/crypto", () => ({
  decryptToken: (v: string) => v,
  encryptToken: (v: string) => v,
}));

import { createClient } from "@/lib/db/server";
import { disconnectStrava } from "@/app/(app)/(protected)/dashboard/strava-actions";

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

// Records every .from(table) call and the terminal .delete().eq(...) /
// .select().eq().maybeSingle() calls made against it, so the test can
// assert exactly which tables were touched without a full fake Postgres.
function fakeSupabase(userId: string, hasToken: boolean) {
  const deletedFrom: { table: string; column: string; value: string }[] = [];

  function builderFor(table: string) {
    const builder = {
      select: () => builder,
      eq: () => builder,
      maybeSingle: async () => ({
        data: hasToken ? { access_token_encrypted: "encrypted-token" } : null,
        error: null,
      }),
      delete: () => ({
        eq: (column: string, value: string) => {
          deletedFrom.push({ table, column, value });
          return Promise.resolve({ error: null });
        },
      }),
    };
    return builder;
  }

  return {
    client: {
      auth: { getClaims: async () => ({ data: { claims: { sub: userId } } }) },
      from: (table: string) => builderFor(table),
    },
    deletedFrom,
  };
}

describe("disconnectStrava", () => {
  it("deletes the connected account and purges unreviewed pending matches for that athlete", async () => {
    const { client, deletedFrom } = fakeSupabase("athlete-1", true);
    vi.mocked(createClient).mockResolvedValue(client as never);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 200 })));

    await disconnectStrava();

    expect(deletedFrom).toContainEqual({ table: "connected_accounts", column: "provider", value: "strava" });
    expect(deletedFrom).toContainEqual({ table: "strava_pending_matches", column: "athlete_id", value: "athlete-1" });
    // Never touches completed_workouts/workout_completions -- the athlete's
    // already-approved training log is retained, not purged on disconnect.
    expect(deletedFrom.some((d) => d.table === "completed_workouts" || d.table === "workout_completions")).toBe(false);
  });

  it("still purges pending matches even when Strava's own deauthorize call fails", async () => {
    const { client, deletedFrom } = fakeSupabase("athlete-2", true);
    vi.mocked(createClient).mockResolvedValue(client as never);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network error")));

    await disconnectStrava();

    expect(deletedFrom).toContainEqual({ table: "strava_pending_matches", column: "athlete_id", value: "athlete-2" });
  });

  it("does nothing when there's no session", async () => {
    const client = { auth: { getClaims: async () => ({ data: null }) }, from: vi.fn() };
    vi.mocked(createClient).mockResolvedValue(client as never);

    await disconnectStrava();

    expect(client.from).not.toHaveBeenCalled();
  });
});
