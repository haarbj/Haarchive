import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchRecentActivities, StravaRateLimitError } from "@/lib/strava/client";

function jsonResponse(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: init.headers,
  });
}

describe("fetchRecentActivities rate-limit handling", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("retries once and succeeds when Retry-After is short", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, { status: 429, headers: { "Retry-After": "1" } }))
      .mockResolvedValueOnce(jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchRecentActivities("token", 0);

    expect(result).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws StravaRateLimitError without retrying when Retry-After is long", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({}, { status: 429, headers: { "Retry-After": "900" } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchRecentActivities("token", 0)).rejects.toMatchObject(
      new StravaRateLimitError(900),
    );
    // Exactly one attempt -- a long Retry-After must not be retried at all,
    // since this is a single user-initiated sync, not a background job.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws StravaRateLimitError after one retry still fails, never looping further", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, { status: 429, headers: { "Retry-After": "1" } }))
      .mockResolvedValueOnce(jsonResponse({}, { status: 429, headers: { "Retry-After": "2" } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchRecentActivities("token", 0)).rejects.toMatchObject(new StravaRateLimitError(2));
    // Exactly one retry -- the second 429 fails immediately rather than
    // retrying again, so this can never become an unbounded retry storm.
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("defaults to 15s when Retry-After is missing", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({}, { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchRecentActivities("token", 0)).rejects.toMatchObject(new StravaRateLimitError(15));
  });
});
