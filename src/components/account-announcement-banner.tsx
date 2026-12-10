"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useAuthStatus } from "@/lib/use-auth-status";
import { dismissAnnouncement, loadUndismissedAnnouncements, markAnnouncementSeen, type AnnouncementState } from "@/app/(app)/announcement-actions";

// The account-level counterpart to FeatureAnnouncement (see that file's
// own header): that one is homepage-only, dismissed via localStorage, and
// meant for one major launch shown to every visitor including signed-out
// ones. This one is for a signed-in account specifically -- dismissal has
// to persist across devices, which means it has to live in the database,
// not the browser -- and it mounts in the root layout (below SiteHeader)
// so it follows a signed-in user across every page, not just one.
//
// useAuthStatus starts "loading" on both server and client render and
// resolves async, so this is safe to mount as an ordinary client
// component with no next/dynamic(ssr:false) wrapper -- unlike
// FeatureAnnouncement, nothing here does a synchronous browser-only read
// in its initial render.
export function AccountAnnouncementBanner() {
  const authStatus = useAuthStatus();
  const [announcements, setAnnouncements] = useState<AnnouncementState[]>([]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let cancelled = false;
    loadUndismissedAnnouncements().then((result) => {
      if (cancelled) return;
      setAnnouncements(result);
      for (const announcement of result) markAnnouncementSeen(announcement.key);
    });
    return () => {
      cancelled = true;
    };
  }, [authStatus]);

  if (announcements.length === 0) return null;

  function dismiss(key: string) {
    setAnnouncements((current) => current.filter((a) => a.key !== key));
    dismissAnnouncement(key);
  }

  // Clicking through only marks it seen (already true from the mount
  // effect above, repeated here for clarity) -- it does NOT dismiss. Only
  // the explicit close button does that. A reader who clicked through
  // without using the close button still sees the banner next session;
  // that's the literal spec ("clicking it... marks it seen", a separate
  // thing from dismissal), not an oversight.
  function openReleasePage(key: string) {
    markAnnouncementSeen(key);
  }

  return (
    <div>
      {announcements.map((announcement) => (
        <div key={announcement.key} className="relative bg-zinc-950 text-white dark:bg-zinc-900">
          <div className="mx-auto flex w-full max-w-content flex-col items-start gap-2 px-6 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <Link
              href={announcement.releaseHref}
              onClick={() => openReleasePage(announcement.key)}
              className="min-w-0 text-sm font-medium text-zinc-100 hover:text-white"
            >
              {announcement.notificationText}
            </Link>
            <button
              type="button"
              onClick={() => dismiss(announcement.key)}
              aria-label="Dismiss announcement"
              className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded text-zinc-600 transition hover:text-zinc-300"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
