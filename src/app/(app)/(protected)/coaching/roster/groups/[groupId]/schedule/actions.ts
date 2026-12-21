"use server";

import { getAppSession } from "@/lib/auth/session";
import { publishWorkouts } from "../../../../athletes/[athleteId]/schedule/actions";

export type PublishGroupResult = {
  error?: string;
  publishedCount?: number;
  /** Per-athlete failures -- a partial failure never blocks the rest of
   * the group, same "collect per-member outcomes, never all-or-nothing"
   * discipline assignProgramToGroup already established. The caller
   * already has the group's member list (it built idsByAthlete from it),
   * so this only needs the athleteId back, not the name. */
  failed?: { athleteId: string; error: string }[];
};

// The group-schedule equivalent of assignProgramToGroup: loops the
// existing, tested single-athlete publishWorkouts per member rather than
// duplicating its logic. idsByAthlete is computed server-side by the
// group schedule page (date-range bucketed to the exact phase/week/day
// scope the coach clicked "Publish" on) and handed back here unchanged --
// a group grants no publishing authority of its own, so publishWorkouts'
// own coach_athletes check still runs per athlete underneath this.
export async function publishWorkoutsForGroup(idsByAthlete: Record<string, string[]>): Promise<PublishGroupResult> {
  const session = await getAppSession();
  if (!session?.isPrivateCoach) return { error: "Not authorized." };

  let publishedCount = 0;
  const failed: { athleteId: string; error: string }[] = [];
  for (const [athleteId, ids] of Object.entries(idsByAthlete)) {
    if (ids.length === 0) continue;
    const result = await publishWorkouts(ids, athleteId);
    if (result.error) {
      failed.push({ athleteId, error: result.error });
      continue;
    }
    publishedCount += result.publishedCount ?? 0;
  }
  return { publishedCount, failed: failed.length > 0 ? failed : undefined };
}
