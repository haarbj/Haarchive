import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { resolveViewAsState } from "@/lib/private-coaching/view-as";
import { ViewAsBanner } from "@/components/private-coaching/view-as-banner";
import { EVIDENCE_TIER_LABELS, depthLabel, getMentalRoutine } from "@/lib/mental-training/routines";
import { getMentalSkill } from "@/lib/mental-training/skills";
import { GOAL_SETTING_SITTINGS } from "@/lib/mental-training/goal-setting-sittings";
import {
  loadMentalRoutineStatuses,
  loadMyMentalArtifacts,
  loadMyPurposeSittings,
  savePurposeStatement,
  saveCueWords,
  saveIfThenPlan,
} from "../actions";
import { ViewAsReadOnlyProvider } from "../view-as-context";
import { MarkCompleteButton } from "./mark-complete-button";
import { GuidedPracticeLauncher } from "./guided-practice-launcher";
import { GoalSettingSittings } from "./goal-setting-sittings";
import { SegmentScaffoldForm } from "./segment-scaffold-form";
import { RacePreparationWorkspace } from "./race-preparation-workspace";
import { AdversityToolkit } from "./adversity-toolkit";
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

  const skill = getMentalSkill(routine.skillKey);

  // Prompt 6 (S-V01a): the same resolution the hub page does, so the
  // banner and the completion-disabling context are both correct here
  // too -- this is the page where the original bug actually lived
  // (Visualization's Step 4 of 4 offering an enabled Finish with no
  // visible cue this was a coach's View-as preview).
  const supabase = await createClient();
  const viewAs = session.isPrivateCoach ? await resolveViewAsState(supabase, session.userId) : null;
  const viewAsAthleteName = viewAs
    ? ((await supabase.from("profiles").select("display_name").eq("id", viewAs.athleteId).maybeSingle<{ display_name: string }>()).data
        ?.display_name ?? "this athlete")
    : null;

  const isGoalSetting = routine.key === "goal-purpose-setting";
  // Independent reads, fetched in parallel rather than as sequential round
  // trips. loadMyPurposeSittings is only needed on the one Goal Setting
  // page (its three sittings live in rows this reader doesn't otherwise
  // touch), so it's skipped on every other skill page.
  const [statuses, myArtifacts, purposeSittings] = await Promise.all([
    loadMentalRoutineStatuses(),
    loadMyMentalArtifacts(),
    isGoalSetting ? loadMyPurposeSittings() : Promise.resolve(null),
  ]);
  const status = statuses.find((s) => s.routineKey === routine.key);
  const lastPracticedAt = status?.lastCompletedAt ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const alreadyPracticedToday = lastPracticedAt != null && lastPracticedAt.slice(0, 10) === today;

  const existingArtifact = routine.artifactType ? myArtifacts[routine.artifactType] : null;
  const isSegmentStrategy = routine.key === "segment-strategy" && routine.segmentScaffold != null;
  const isGuidedPractice = routine.guidedPractice != null;
  const usesPracticeShell = isGoalSetting || isSegmentStrategy || isGuidedPractice;
  const guidedSaveAction =
    routine.artifactType === "cue_words" ? saveCueWords : routine.artifactType === "if_then_plan" ? saveIfThenPlan : undefined;
  // Prompt 5: Race Preparation and Responding to Adversity are neither a
  // single linear Guided Practice (usesPracticeShell) nor the plain flat
  // Learn/Rehearse/Use/Reflect page -- each gets its own dedicated
  // workspace/toolkit component instead, so both the generic flat block
  // and the manual Mark Complete fallback are suppressed for them (their
  // own components are what reads/writes artifacts and records practice
  // events now).
  const isRacePreparation = routine.key === "race-preparation";
  const isAdversityToolkit = routine.key === "responding-to-adversity";
  const hasDedicatedExperience = isRacePreparation || isAdversityToolkit;

  return (
    <ViewAsReadOnlyProvider active={viewAs != null}>
      <Container variant="dashboard">
      <div className="py-10">
        <BackLink href="/mental-training">Mental Training</BackLink>
        {viewAsAthleteName ? <ViewAsBanner athleteName={viewAsAthleteName} /> : null}
        <div className="flex flex-wrap items-center gap-2">
          <Heading variant="compact">{routine.name}</Heading>
          {status?.assignedByCoachName ? (
            <Badge tone="tip">Assigned by {status.assignedByCoachName}</Badge>
          ) : status?.lastCompletedAt ? (
            <Badge tone="neutral">Self-selected</Badge>
          ) : null}
        </div>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{routine.situation}</p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {routine.outcome} {"·"} {routine.estimatedMinutes} {"·"} {depthLabel(routine)}
        </p>
        {status?.coachNote ? (
          <p className="mt-2 text-sm text-zinc-600 italic dark:text-zinc-300">{"“"}{status.coachNote}{"”"}</p>
        ) : null}

        {isRacePreparation ? (
          <div className="mt-6">
            <RacePreparationWorkspace
              artifacts={myArtifacts}
              savePurposeStatementAction={savePurposeStatement}
              saveCueWordsAction={saveCueWords}
              saveIfThenPlanAction={saveIfThenPlan}
            />
          </div>
        ) : isAdversityToolkit ? (
          <div className="mt-6">
            <AdversityToolkit />
          </div>
        ) : null}

        {usesPracticeShell ? (
          <div className="mt-6">
            {isGoalSetting ? (
              <GoalSettingSittings
                sittings={GOAL_SETTING_SITTINGS}
                savedSittings={purposeSittings ?? { "1": null, "2": null, "3": null }}
                existingStatement={myArtifacts.purpose_statement}
                savePurposeStatementAction={savePurposeStatement}
              />
            ) : isSegmentStrategy && routine.segmentScaffold ? (
              <SegmentScaffoldForm
                scaffold={routine.segmentScaffold}
                initialContent={existingArtifact?.content ?? ""}
                initialContextLabel={existingArtifact?.contextLabel ?? ""}
              />
            ) : routine.guidedPractice ? (
              <GuidedPracticeLauncher
                routineKey={routine.key}
                practiceName={routine.name}
                script={routine.guidedPractice}
                initialSaveContent={existingArtifact?.content ?? ""}
                initialContextLabel={existingArtifact?.contextLabel ?? ""}
                saveAction={guidedSaveAction}
              />
            ) : null}
          </div>
        ) : null}

        {hasDedicatedExperience ? null : (
          <details className="mt-8" open={!usesPracticeShell}>
            {usesPracticeShell ? (
              <summary className="cursor-pointer text-sm font-semibold text-zinc-600 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-300 dark:decoration-white/20 dark:hover:decoration-white">
                Learn, rehearse, use, reflect
              </summary>
            ) : null}
            <div className={usesPracticeShell ? "mt-4" : ""}>
              <section>
                <h2 className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Learn it</h2>
                <p className="mt-2 text-zinc-700 dark:text-zinc-300">{routine.learn}</p>
                {routine.evidenceClaims.length > 0 ? (
                  <div className="mt-3 space-y-2 rounded-control border border-black/10 p-3 dark:border-white/10">
                    <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">What the evidence says</p>
                    {routine.evidenceClaims.map((claim, index) => (
                      <div key={index}>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={claim.tier === "strong" || claim.tier === "promising" ? "research" : "neutral"}>
                            {EVIDENCE_TIER_LABELS[claim.tier]}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{claim.claim}</p>
                        {claim.source ? <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{claim.source}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>

              <section className="mt-6">
                <h2 className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Rehearse it</h2>
                <div className="mt-3 space-y-4">
                  {routine.rehearse.map((exercise) => (
                    <div key={exercise.title}>
                      <h3 className="font-semibold text-zinc-900 dark:text-white">
                        {exercise.title}
                        {exercise.durationLabel ? <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">{exercise.durationLabel}</span> : null}
                      </h3>
                      <p className="mt-1 text-zinc-700 dark:text-zinc-300">{exercise.body}</p>
                      {exercise.source ? <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{exercise.source}</p> : null}
                    </div>
                  ))}
                </div>
              </section>

              {routine.normalization ? (
                <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">{routine.normalization}</p>
              ) : null}

              <section className="mt-6">
                <h2 className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Use it</h2>
                <p className="mt-2 text-zinc-700 dark:text-zinc-300">{routine.use}</p>
              </section>

              <section className="mt-6">
                <h2 className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Reflect</h2>
                <p className="mt-2 text-zinc-700 dark:text-zinc-300">{routine.reflectExercise}</p>
              </section>

              {routine.minimumVersion ? <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">{routine.minimumVersion}</p> : null}

              <div className="mt-6 rounded-control border border-black/10 p-4 dark:border-white/10">
                <p className="text-sm text-zinc-700 italic dark:text-zinc-300">{routine.guidance}</p>
                <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{routine.guidanceSource}</p>
              </div>
            </div>
          </details>
        )}

        {routine.advanced ? (
          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-semibold text-zinc-600 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-300 dark:decoration-white/20 dark:hover:decoration-white">
              Advanced: {routine.advanced.title}
            </summary>
            <div className="mt-3 space-y-3">
              <p className="text-zinc-700 dark:text-zinc-300">{routine.advanced.body}</p>
              {(routine.advanced.exercises ?? []).map((exercise) => (
                <div key={exercise.title}>
                  <h3 className="font-semibold text-zinc-900 dark:text-white">
                    {exercise.title}
                    {exercise.durationLabel ? <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">{exercise.durationLabel}</span> : null}
                  </h3>
                  <p className="mt-1 text-zinc-700 dark:text-zinc-300">{exercise.body}</p>
                  {exercise.source ? <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{exercise.source}</p> : null}
                </div>
              ))}
            </div>
          </details>
        ) : null}

        <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
          Read deeper:{" "}
          <Link href={routine.readDeeperHref} className={textLinkClass}>
            {routine.readDeeperLabel}
          </Link>
          {skill ? (
            <>
              {" "}
              {"·"} Part of <span className="font-medium">{skill.name}</span>
            </>
          ) : null}
        </p>

        {/*
          usesPracticeShell routines (Goal Setting, Segment Strategy, and
          every routine with a guidedPractice script) already save through
          the shell rendered above. Race Preparation and Responding to
          Adversity (hasDedicatedExperience) have no single completion of
          their own either -- each piece of their workspace/toolkit
          records its own practice event against its own real routine
          (Visualization, Segment Strategy, cue words, a scenario
          practice), so there's nothing left for a manual fallback button
          to mark complete on this page.
        */}
        {!usesPracticeShell && !hasDedicatedExperience ? (
          <div className="mt-8">
            <MarkCompleteButton routineKey={routine.key} alreadyPracticedToday={alreadyPracticedToday} />
          </div>
        ) : null}
      </div>
      </Container>
    </ViewAsReadOnlyProvider>
  );
}
