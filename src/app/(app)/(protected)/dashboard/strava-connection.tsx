"use client";

import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";

import { disconnectStrava } from "@/app/(app)/(protected)/dashboard/strava-actions";
import { SyncStravaButton } from "@/app/(app)/(protected)/dashboard/sync-strava-button";
import { workoutTypeLabel } from "@/app/(app)/(protected)/plan/format-workout";
import { formatDate, formatMiles, formatRelativeTime } from "@/lib/format";
import type { WorkoutType } from "@/lib/coaching-engine";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

export type LatestStravaActivity = {
  distanceM: number;
  workoutType: WorkoutType;
  matchedScheduledDate: string;
};

type StravaConnectionProps = {
  connected: boolean;
  lastSyncedAt: string | null;
  latestActivity: LatestStravaActivity | null;
};

export function StravaConnection({ connected, lastSyncedAt, latestActivity }: StravaConnectionProps) {
  // "Powered by Strava" only ships in a black-text (for light backgrounds)
  // and an all-white (for dark backgrounds) variant -- same reasoning as
  // the footer logo's light/dark swap in site-footer.tsx, just the other
  // asset family. The Connect button itself is a solid #FC5200-filled SVG
  // (see public/brand/strava/btn-connect-orange.svg), so it's opaque
  // against either Card background and needs no swap.
  const { theme } = useTheme();
  const isDarkTheme = theme === "dark";

  return (
    <Card padding="md">
      <p className="text-xs font-semibold tracking-wide text-zinc-600 uppercase dark:text-zinc-300">
        Strava
      </p>
      {connected ? (
        <>
          <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-200">
            <span className="font-semibold text-zinc-900 dark:text-white">Last synced </span>
            {lastSyncedAt ? formatRelativeTime(lastSyncedAt) : "Never synced yet"}
          </p>
          {latestActivity && (
            <>
              <p className="mt-1.5 text-sm text-zinc-700 dark:text-zinc-200">
                <span className="font-semibold text-zinc-900 dark:text-white">Latest activity </span>
                {formatMiles(latestActivity.distanceM)} {workoutTypeLabel(latestActivity.workoutType)}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                <Check className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                Matched to {formatDate(latestActivity.matchedScheduledDate)} workout
              </p>
            </>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <SyncStravaButton />
            <form action={disconnectStrava}>
              <Button type="submit" variant="outline" size="sm">
                Disconnect
              </Button>
            </form>
          </div>
          <Image
            src={isDarkTheme ? "/brand/strava/powered-by-white.svg" : "/brand/strava/powered-by-orange.svg"}
            alt="Powered by Strava"
            width={148}
            height={15}
            className="mt-4"
          />
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            Connect Strava to automatically match your runs to scheduled workouts.
          </p>
          <Link href="/auth/strava" className="mt-3 inline-flex">
            <Image
              src="/brand/strava/btn-connect-orange.svg"
              alt="Connect with Strava"
              width={237}
              height={48}
            />
          </Link>
        </>
      )}
    </Card>
  );
}
