import { afterEach, describe, expect, it, vi } from "vitest";

// announcement_dismissals is deny-all RLS (see its migration's header) --
// every call here goes through createServiceRoleClient alone, gated by
// getAppSession(). Covers both dismissal entry points the UI has
// (AccountAnnouncementBanner's close button and clicking through to the
// release page): both call dismissAnnouncement, which is the one function
// under test for that behavior -- there's no component-rendering test
// infra in this repo (see account-actions.test.ts's own comment), so the
// click-through-vs-close-button distinction itself was verified
// interactively, not here.

vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));

import { getAppSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { dismissAnnouncement, loadUndismissedAnnouncements, markAnnouncementSeen } from "@/app/(app)/announcement-actions";
import { announcements } from "@/lib/announcements";
import { createScriptedSupabaseClient } from "./supabase-test-utils";
import type { AppSession } from "@/lib/auth/session";

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

function baseSession(overrides: Partial<NonNullable<AppSession>> = {}): AppSession {
  return {
    userId: "user-1",
    email: "runner@example.com",
    memberships: [],
    isAthlete: false,
    isCoach: false,
    athleteTeamId: null,
    coachTeamId: null,
    approved: false,
    isAdmin: false,
    permissions: [],
    isPrivateCoach: false,
    isSelfServeCoach: false,
    isCoachedAthlete: false,
    ...overrides,
  };
}

describe("loadUndismissedAnnouncements", () => {
  it("returns nothing when nobody is signed in, never touching the database", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    const result = await loadUndismissedAnnouncements();
    expect(result).toEqual([]);
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });

  it("returns every announcement for a signed-in user with no dismissal row yet", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession());
    const { client } = createScriptedSupabaseClient(
      [{ table: "announcement_dismissals", result: { data: [], error: null } }],
      "user-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await loadUndismissedAnnouncements();
    expect(result.map((a) => a.key)).toEqual(announcements.map((a) => a.key));
  });

  it("excludes an announcement the user has already dismissed", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession());
    const { client } = createScriptedSupabaseClient(
      [
        {
          table: "announcement_dismissals",
          result: { data: [{ announcement_key: "mental-training-launch", dismissed_at: "2026-12-11T00:00:00Z" }], error: null },
        },
      ],
      "user-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await loadUndismissedAnnouncements();
    expect(result.find((a) => a.key === "mental-training-launch")).toBeUndefined();
  });

  it("still includes an announcement that was only marked seen, not dismissed", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession());
    const { client } = createScriptedSupabaseClient(
      [
        {
          table: "announcement_dismissals",
          result: { data: [{ announcement_key: "mental-training-launch", dismissed_at: null }], error: null },
        },
      ],
      "user-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await loadUndismissedAnnouncements();
    expect(result.find((a) => a.key === "mental-training-launch")).toBeDefined();
  });

  it("excludes an expired announcement even when never dismissed", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-03-11T00:00:00Z"));
    vi.mocked(getAppSession).mockResolvedValue(baseSession());
    const { client } = createScriptedSupabaseClient(
      [{ table: "announcement_dismissals", result: { data: [], error: null } }],
      "user-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await loadUndismissedAnnouncements();
    expect(result.find((a) => a.key === "mental-training-launch")).toBeUndefined();
  });
});

describe("markAnnouncementSeen", () => {
  it("upserts seen_at only, leaving dismissed_at untouched (a prior dismissal survives a later seen call)", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession());
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "announcement_dismissals", result: { data: null, error: null } }],
      "user-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    await markAnnouncementSeen("mental-training-launch");

    const upsertCall = callLog[0].calls.find((c) => c.method === "upsert");
    expect(upsertCall).toBeDefined();
    const payload = upsertCall!.args[0] as Record<string, unknown>;
    expect(payload.user_id).toBe("user-1");
    expect(payload.announcement_key).toBe("mental-training-launch");
    expect(payload.seen_at).toBeTypeOf("string");
    expect(payload.dismissed_at).toBeUndefined();
  });

  it("does nothing when nobody is signed in", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    await markAnnouncementSeen("mental-training-launch");
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });
});

describe("dismissAnnouncement -- covers both the banner's close button and clicking through to the release page", () => {
  it("upserts both seen_at and dismissed_at", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession());
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "announcement_dismissals", result: { data: null, error: null } }],
      "user-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    await dismissAnnouncement("mental-training-launch");

    const upsertCall = callLog[0].calls.find((c) => c.method === "upsert");
    expect(upsertCall).toBeDefined();
    const payload = upsertCall!.args[0] as Record<string, unknown>;
    expect(payload.user_id).toBe("user-1");
    expect(payload.announcement_key).toBe("mental-training-launch");
    expect(payload.seen_at).toBeTypeOf("string");
    expect(payload.dismissed_at).toBeTypeOf("string");
  });

  it("is per-user: dismissing for one account never touches another's row (scoped by session.userId alone)", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession({ userId: "user-2" }));
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "announcement_dismissals", result: { data: null, error: null } }],
      "user-2",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    await dismissAnnouncement("mental-training-launch");

    const upsertCall = callLog[0].calls.find((c) => c.method === "upsert");
    const payload = upsertCall!.args[0] as Record<string, unknown>;
    expect(payload.user_id).toBe("user-2");
  });

  it("does nothing when nobody is signed in", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    await dismissAnnouncement("mental-training-launch");
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });
});
