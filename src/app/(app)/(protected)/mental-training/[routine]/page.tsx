import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { getMentalRoutine } from "@/lib/mental-training/routines";
import { loadMentalRoutineStatuses } from "../actions";
import { MarkCompleteButton } from "./mark-complete-button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { BackLink } from "@/components/ui/back-link";
import { Badge } from "@/components/ui/badge";
import { textLinkClass } from "@/components/ui/text-link";

export async function generateMetadata({ params }: { params: Promise<{ routine: string }> }): Promise<Metadata> {
  const { routine: routineKey } = await params;
  const routine = getMentalRoutine(routineKey);
  return { title: routine?.name ?? "Mental Training", robots: { index: false, follow: false } };
}

export default async function MentalRoutinePage({ params }: { params: Promise<{ routine: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login");

  const { routine: routineKey } = await params;
  const routine = getMentalRoutine(routineKey);
  if (!routine) notFound();

  const statuses = await loadMentalRoutineStatuses();
  const status = statuses.find((s) => s.routineKey === routine.key);
  const lastCompletedAt = status?.lastCompletedAt ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const alreadyDoneToday = lastCompletedAt != null && lastCompletedAt.slice(0, 10) === today;

  return (
    <Container variant="dashboard">
      <div className="py-10">
        <BackLink href="/mental-training">Mental Training</BackLink>
        <div className="flex items-center gap-2">
          <Heading variant="compact">{routine.name}</Heading>
          {status?.assignedByCoachName ? <Badge tone="tip">Assigned by {status.assignedByCoachName}</Badge> : null}
        </div>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{routine.frequency}</p>

        <div className="mt-8 space-y-8">
          {routine.phases.map((phase, phaseIndex) => (
            <section key={phaseIndex}>
              {phase.label ? (
                <h2 className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
                  {phase.label}
                  {phase.durationLabel ? ` · ${phase.durationLabel}` : ""}
                </h2>
              ) : null}
              <div className={`space-y-5 ${phase.label ? "mt-3" : ""}`}>
                {phase.exercises.map((exercise) => (
                  <div key={exercise.title}>
                    <h3 className="font-semibold text-zinc-900 dark:text-white">
                      {exercise.title}
                      {exercise.durationLabel ? (
                        <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">{exercise.durationLabel}</span>
                      ) : null}
                    </h3>
                    <p className="mt-1 text-zinc-700 dark:text-zinc-300">{exercise.body}</p>
                    {exercise.source ? <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{exercise.source}</p> : null}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-8 rounded-control border border-black/10 p-4 dark:border-white/10">
          <p className="text-sm text-zinc-700 italic dark:text-zinc-300">{routine.guidance}</p>
          <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{routine.guidanceSource}</p>
        </div>

        {routine.minimumVersion ? (
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">{routine.minimumVersion}</p>
        ) : null}

        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          Read deeper:{" "}
          <Link href={routine.readDeeperHref} className={textLinkClass}>
            {routine.readDeeperLabel}
          </Link>
        </p>

        <div className="mt-8">
          <MarkCompleteButton routineKey={routine.key} alreadyDoneToday={alreadyDoneToday} />
        </div>
      </div>
    </Container>
  );
}
