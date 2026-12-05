import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { MENTAL_ROUTINES } from "@/lib/mental-training/routines";
import { loadMentalRoutineStatuses } from "./actions";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateSafe } from "@/lib/format";

export const metadata: Metadata = {
  title: "Mental Training",
  robots: { index: false, follow: false },
};

// Open to any signed-in account -- (protected)/layout.tsx already gates
// this route on "someone is signed in," the same free check every other
// route under (protected) gets; no coach/athlete relationship is required
// to open it. A sibling to the coaching tab, not nested under it, since
// nesting it under coaching/ would wrongly imply a coaching relationship
// is a prerequisite.
export default async function MentalTrainingPage() {
  const session = await getAppSession();
  if (!session) redirect("/login");

  const statuses = await loadMentalRoutineStatuses();
  const lastCompletedByKey = new Map(statuses.map((s) => [s.routineKey, s.lastCompletedAt]));
  const assignedByCoachByKey = new Map(statuses.map((s) => [s.routineKey, s.assignedByCoachName]));

  return (
    <Container variant="dashboard">
      <div className="py-10">
        <Heading variant="compact">Mental Training</Heading>
        {/* Deliberately not a checklist: the design principle behind this
            tab is that these routines are guides to open and read through,
            not another box to check off, which would just add the kind of
            mental interference they're meant to reduce. Each card links to
            the routine's own page. Completion itself should come from the
            routine's own action wherever it has one (a saved field, a
            finished video, in Prompt 3) -- a manual "mark complete" button
            is only the fallback for a routine with no such action, which
            both routines here are for now. */}
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          The same mental skills covered in the Psychology library, turned into routines you actually run through. Open one and
          work through it. Where a routine has a real step to finish, finishing it marks it done on its own; otherwise there is
          a button to mark it done yourself.
        </p>

        <div className="mt-8 space-y-4">
          {MENTAL_ROUTINES.map((routine) => {
            const lastCompletedAt = lastCompletedByKey.get(routine.key) ?? null;
            const lastCompletedLabel = formatDateSafe(lastCompletedAt);
            const assignedByCoachName = assignedByCoachByKey.get(routine.key) ?? null;
            return (
              <Link key={routine.key} href={`/mental-training/${routine.key}`} className="block">
                <Card padding="md" className="transition hover:border-black/20 dark:hover:border-white/20">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">{routine.name}</h2>
                        {assignedByCoachName ? <Badge tone="tip">Assigned by {assignedByCoachName}</Badge> : null}
                      </div>
                      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{routine.frequency}</p>
                    </div>
                    <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                      {lastCompletedLabel ? `Last done ${lastCompletedLabel}` : "Not done yet"}
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </Container>
  );
}
