"use server";

import { getAppSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { announcements } from "@/lib/announcements";

// announcement_dismissals is deny-all RLS (see its migration's header) --
// every read and write here goes through the service-role client, gated
// only by getAppSession(): any signed-in account can see and dismiss its
// own announcement state, there's no further authorization to check
// (this mirrors Mental Training's own athlete-facing actions, which are
// open to any signed-in account the same way).

export type AnnouncementState = {
  key: string;
  notificationText: string;
  releaseHref: string;
};

/**
 * The announcements a signed-in user hasn't dismissed yet. Called from
 * the app shell on every authenticated page load (see
 * account-announcement-bell.tsx) -- cheap, one query, filtered in app
 * code against the small hardcoded `announcements` list rather than a
 * join, since there's no announcements table to join against.
 */
export async function loadUndismissedAnnouncements(): Promise<AnnouncementState[]> {
  const session = await getAppSession();
  if (!session) return [];

  const admin = createServiceRoleClient();
  const { data } = await admin
    .from("announcement_dismissals")
    .select("announcement_key, dismissed_at")
    .eq("user_id", session.userId)
    .returns<{ announcement_key: string; dismissed_at: string | null }[]>();

  const dismissedKeys = new Set((data ?? []).filter((r) => r.dismissed_at != null).map((r) => r.announcement_key));
  const now = Date.now();
  return announcements
    .filter((a) => !dismissedKeys.has(a.key))
    .filter((a) => !a.expiresAt || new Date(a.expiresAt).getTime() > now)
    .map((a) => ({ key: a.key, notificationText: a.notificationText, releaseHref: a.releaseHref }));
}

/** Records that the banner was shown this session, without dismissing it -- a user who hasn't acted on it yet should still see it next time. Upsert, since a later call (another tab, another day) just restates the same fact. */
export async function markAnnouncementSeen(announcementKey: string): Promise<void> {
  const session = await getAppSession();
  if (!session) return;

  const admin = createServiceRoleClient();
  await admin
    .from("announcement_dismissals")
    .upsert(
      { user_id: session.userId, announcement_key: announcementKey, seen_at: new Date().toISOString() },
      { onConflict: "user_id,announcement_key", ignoreDuplicates: false },
    );
}

/** The only thing that actually hides the banner going forward -- clicking the notification (which also opens the release page) or an explicit dismiss both call this. */
export async function dismissAnnouncement(announcementKey: string): Promise<void> {
  const session = await getAppSession();
  if (!session) return;

  const admin = createServiceRoleClient();
  const now = new Date().toISOString();
  await admin
    .from("announcement_dismissals")
    .upsert(
      { user_id: session.userId, announcement_key: announcementKey, seen_at: now, dismissed_at: now },
      { onConflict: "user_id,announcement_key", ignoreDuplicates: false },
    );
}
