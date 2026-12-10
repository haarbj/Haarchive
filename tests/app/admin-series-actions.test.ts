import { afterEach, describe, expect, it, vi } from "vitest";

// Covers the admin series-authoring actions (createSeries, updateSeries,
// assignArticleToSeries, updateSeriesMembership, removeArticleFromSeries)
// added for the article series feature -- see
// 20261210020000_article_series.sql and src/lib/articles/series.ts.
// Interactive browser verification of the admin UI itself wasn't possible
// in this session (it needs the one real ADMIN_EMAILS account, which this
// session has no credentials for -- same constraint as other sessions'
// credential-access blockers); this exercises the same server actions the
// admin UI calls directly, the way view-as-mutation-refusal.test.ts
// already does for a different admin surface.

vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("@/lib/notifications/create-notification", () => ({ createNotification: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { getAppSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/db/service-role";
import {
  assignArticleToSeries,
  createSeries,
  removeArticleFromSeries,
  updateSeries,
  updateSeriesMembership,
} from "@/app/(app)/(protected)/admin/articles/actions";
import { createScriptedSupabaseClient } from "./supabase-test-utils";

const ADMIN_SESSION = { userId: "admin-1", isAdmin: true } as never;
const NON_ADMIN_SESSION = { userId: "user-1", isAdmin: false } as never;

afterEach(() => {
  vi.clearAllMocks();
});

function formData(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
}

describe("createSeries", () => {
  it("refuses a non-admin session without touching the database", async () => {
    vi.mocked(getAppSession).mockResolvedValue(NON_ADMIN_SESSION);
    const result = await createSeries({}, formData({ title: "X", description: "Y" }));
    expect(result.error).toBe("Not authorized.");
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });

  it("requires both a title and a description", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const result = await createSeries({}, formData({ title: "", description: "" }));
    expect(result.error).toBe("Title and description are required.");
  });

  it("rejects a non-positive planned total", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const result = await createSeries({}, formData({ title: "X", description: "Y", plannedTotal: "0" }));
    expect(result.error).toMatch(/positive whole number/);
  });

  it("inserts with a null planned_total when left blank -- open-ended series", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "article_series", result: { data: null, error: null } }],
      "admin-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await createSeries({}, formData({ title: "Fueling Fridays", description: "Desc" }));

    expect(result.success).toBe(true);
    const insertCall = callLog[0].calls.find((c) => c.method === "insert");
    expect((insertCall!.args[0] as { planned_total: number | null }).planned_total).toBeNull();
  });
});

describe("updateSeries", () => {
  it("updates is_completed from the checkbox's 'on' value", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "article_series", result: { data: null, error: null } }],
      "admin-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await updateSeries(
      {},
      formData({ seriesId: "series-1", title: "Fueling Fridays", description: "Desc", isCompleted: "on" }),
    );

    expect(result.success).toBe(true);
    const updateCall = callLog[0].calls.find((c) => c.method === "update");
    expect((updateCall!.args[0] as { is_completed: boolean }).is_completed).toBe(true);
  });
});

describe("assignArticleToSeries", () => {
  it("rejects a non-positive position", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const result = await assignArticleToSeries(
      {},
      formData({ articleId: "article-1", seriesId: "series-1", position: "0" }),
    );
    expect(result.error).toMatch(/positive whole number/);
  });

  it("surfaces a uniqueness violation (duplicate position, or article already in a series) as a plain message", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const { client } = createScriptedSupabaseClient(
      [{ table: "article_series_memberships", result: { data: null, error: { message: "duplicate key", code: "23505" } } }],
      "admin-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    const result = await assignArticleToSeries(
      {},
      formData({ articleId: "article-1", seriesId: "series-1", position: "1" }),
    );

    expect(result.error).toMatch(/already taken|already in a series/);
  });
});

describe("updateSeriesMembership", () => {
  it("refuses a non-admin session", async () => {
    vi.mocked(getAppSession).mockResolvedValue(NON_ADMIN_SESSION);
    const result = await updateSeriesMembership("membership-1", "article-1", { position: 3 });
    expect(result.error).toBe("Not authorized.");
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });

  it("only updates the fields actually provided", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "article_series_memberships", result: { data: null, error: null } }],
      "admin-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    await updateSeriesMembership("membership-1", "article-1", { isAnnounced: true });

    const updateCall = callLog[0].calls.find((c) => c.method === "update");
    expect(updateCall!.args[0]).toEqual({ is_announced: true });
  });
});

describe("removeArticleFromSeries", () => {
  it("deletes the membership row -- restores standalone presentation", async () => {
    vi.mocked(getAppSession).mockResolvedValue(ADMIN_SESSION);
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "article_series_memberships", result: { data: null, error: null } }],
      "admin-1",
    );
    vi.mocked(createServiceRoleClient).mockReturnValue(client as never);

    await removeArticleFromSeries("membership-1", "article-1");

    expect(callLog[0].calls.some((c) => c.method === "delete")).toBe(true);
  });
});
