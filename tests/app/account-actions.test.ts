import { afterEach, describe, expect, it, vi } from "vitest";

// Prompt 7: fetchAccountWorkspaces must derive the menu from the
// resolved View-as state, not from the signed-in user's own roles --
// the live defect was the owner account (isAdmin + content permissions)
// still seeing Admin/Contributor Workspace while viewing as an athlete.
// These tests assert the decision logic directly; the account menu's
// own re-fetch-on-navigation behavior (the other half of the fix) is a
// client hook with no component-rendering test infra in this repo, and
// was verified interactively instead (see the Prompt 7 report).

vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("@/lib/db/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/private-coaching/view-as", () => ({
  resolveViewAsState: vi.fn().mockResolvedValue(null),
}));

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { resolveViewAsState } from "@/lib/private-coaching/view-as";
import { fetchAccountWorkspaces } from "@/app/(app)/account-actions";
import type { AppSession } from "@/lib/auth/session";

afterEach(() => {
  vi.clearAllMocks();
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

describe("fetchAccountWorkspaces", () => {
  it("returns nothing when nobody is signed in", async () => {
    vi.mocked(getAppSession).mockResolvedValue(null);
    const result = await fetchAccountWorkspaces();
    expect(result).toEqual([]);
  });

  it("returns the real workspace list for a non-coach, never calling resolveViewAsState", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession({ isAthlete: true, approved: true }));
    const result = await fetchAccountWorkspaces();
    expect(result).toContainEqual({ label: "Dashboard", href: "/dashboard", showTrainingPlanLink: true });
    expect(resolveViewAsState).not.toHaveBeenCalled();
  });

  it("returns the coach's own real workspace list when no View-as session is active", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession({ isPrivateCoach: true, isAdmin: true, permissions: ["content_contributor"] }));
    vi.mocked(createClient).mockResolvedValue({} as never);
    vi.mocked(resolveViewAsState).mockResolvedValue(null);
    const result = await fetchAccountWorkspaces();
    expect(result).toContainEqual({ label: "Admin", href: "/admin" });
    expect(result).toContainEqual({ label: "Contributor Workspace", href: "/contribute" });
  });

  // The live defect, asserted directly: an owner-shaped session (admin +
  // contributor permissions, exactly the account the bug was found on)
  // must get the plain athlete-shaped menu while View-as is active, with
  // no Admin or Contributor Workspace entry -- the menu logic must not
  // special-case "does this account have no admin roles."
  it("returns the plain athlete-shaped menu during an active View-as session, even for an owner account with admin and contributor permissions", async () => {
    vi.mocked(getAppSession).mockResolvedValue(
      baseSession({ isPrivateCoach: true, isAdmin: true, permissions: ["content_contributor"] }),
    );
    vi.mocked(createClient).mockResolvedValue({} as never);
    vi.mocked(resolveViewAsState).mockResolvedValue({ athleteId: "athlete-1" });

    const result = await fetchAccountWorkspaces();

    expect(result).toEqual([
      { label: "Dashboard", href: "/dashboard" },
      { label: "Mental Training", href: "/mental-training" },
      { label: "My Coaching", href: "/coaching" },
    ]);
  });

  it("never resolves View-as state for a non-private-coach session", async () => {
    vi.mocked(getAppSession).mockResolvedValue(baseSession({ isCoachedAthlete: true }));
    const result = await fetchAccountWorkspaces();
    expect(resolveViewAsState).not.toHaveBeenCalled();
    expect(result).toContainEqual({ label: "My Coaching", href: "/coaching" });
  });
});
