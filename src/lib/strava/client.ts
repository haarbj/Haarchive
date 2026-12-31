import type { StravaActivity } from "@/lib/strava/types";

// Thin wrappers around Strava's REST API -- all the actual I/O, deliberately
// kept separate from map-activity.ts's pure logic. This part can't be
// verified without a real connected Strava account exercising it; the
// mapping/filtering logic it feeds into is unit-tested independently.

// Thrown instead of a plain Error whenever Strava itself returns 429, so a
// caller (strava-actions.ts) can show the athlete a specific "try again in
// N seconds" message instead of a generic failure. retryAfterSeconds comes
// straight from Strava's own Retry-After header when present; only a small
// default is guessed otherwise, since Strava's 15-minute window means a
// wrong guess here is a UX detail, not a correctness issue.
export class StravaRateLimitError extends Error {
  retryAfterSeconds: number;
  constructor(retryAfterSeconds: number) {
    super(`Strava rate limit hit -- retry after ${retryAfterSeconds}s`);
    this.name = "StravaRateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const DEFAULT_RETRY_AFTER_SECONDS = 15;
// One bounded retry, never a loop -- a sync is a single athlete-initiated
// button click, not a background job, so retrying more than once here would
// turn one click into a retry storm against the exact limit we just hit.
// If Strava's own Retry-After says to wait longer than this, it isn't worth
// blocking the request for; surface the rate limit to the athlete instead
// of making them sit through it.
const MAX_RETRY_AFTER_SECONDS_TO_WAIT = 5;

function parseRetryAfterSeconds(res: Response): number {
  const header = res.headers.get("Retry-After");
  const parsed = header ? Number(header) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_RETRY_AFTER_SECONDS;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Shared 429 handling for every Strava API call below: a short, bounded
// wait-and-retry-once when Strava says the wait is brief, otherwise an
// immediate StravaRateLimitError so the caller can tell the athlete exactly
// how long to wait rather than just "try again."
async function stravaFetch(url: string, init: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status !== 429) return res;

  const retryAfterSeconds = parseRetryAfterSeconds(res);
  if (retryAfterSeconds > MAX_RETRY_AFTER_SECONDS_TO_WAIT) {
    throw new StravaRateLimitError(retryAfterSeconds);
  }

  await sleep(retryAfterSeconds * 1000);
  const retried = await fetch(url, init);
  if (retried.status === 429) {
    throw new StravaRateLimitError(parseRetryAfterSeconds(retried));
  }
  return retried;
}

export type RefreshedTokens = {
  accessToken: string;
  refreshToken: string;
};

export async function refreshStravaToken(refreshToken: string): Promise<RefreshedTokens> {
  const res = await stravaFetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });
  if (!res.ok) {
    throw new Error(`Strava token refresh failed with status ${res.status}`);
  }
  const data: { access_token: string; refresh_token: string } = await res.json();
  return { accessToken: data.access_token, refreshToken: data.refresh_token };
}

const PER_PAGE = 50;
const MAX_PAGES = 10; // safety cap: 500 activities per sync, plenty for a "since last sync" window

export async function fetchRecentActivities(accessToken: string, afterUnixSeconds: number): Promise<StravaActivity[]> {
  const activities: StravaActivity[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await stravaFetch(
      `https://www.strava.com/api/v3/athlete/activities?after=${afterUnixSeconds}&per_page=${PER_PAGE}&page=${page}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!res.ok) {
      throw new Error(`Strava activities fetch failed with status ${res.status}`);
    }
    const batch: StravaActivity[] = await res.json();
    activities.push(...batch);
    if (batch.length < PER_PAGE) break;
  }

  return activities;
}

export type StravaStreamSet = {
  latlng?: [number, number][];
  altitude?: number[];
  /** Seconds elapsed since the start of the activity. */
  time?: number[];
  /** Cumulative meters from the start of the activity, Strava's own recorded value (not re-derived from latlng). */
  distance?: number[];
  /** Beats per minute, only present for activities recorded with a heart-rate monitor. */
  heartrate?: number[];
};

type StravaStreamsResponse = {
  latlng?: { data: [number, number][] };
  altitude?: { data: number[] };
  time?: { data: number[] };
  distance?: { data: number[] };
  heartrate?: { data: number[] };
};

// GPS + elevation + time (+ distance/heartrate, for the aerobic-decoupling
// check) for one specific activity -- unlike fetchRecentActivities, which
// only ever returns summaries. Needs the same activity:read_all scope
// already requested during the OAuth connect flow, so no re-authorization
// is needed for existing connected accounts. heartrate is simply absent
// from the response for activities recorded without a HR monitor -- Strava
// doesn't error for a requested key it has no data for.
export async function fetchActivityStreams(accessToken: string, activityId: number): Promise<StravaStreamSet> {
  const res = await stravaFetch(
    `https://www.strava.com/api/v3/activities/${activityId}/streams?keys=latlng,altitude,time,distance,heartrate&key_by_type=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!res.ok) {
    throw new Error(`Strava streams fetch failed with status ${res.status}`);
  }
  const data: StravaStreamsResponse = await res.json();
  return {
    latlng: data.latlng?.data,
    altitude: data.altitude?.data,
    time: data.time?.data,
    distance: data.distance?.data,
    heartrate: data.heartrate?.data,
  };
}
