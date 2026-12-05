import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { EVIDENCE_TIER_LABELS, depthLabel, getMentalRoutine } from "@/lib/mental-training/routines";
import { getMentalSkill } from "@/lib/mental-training/skills";
import { loadMentalRoutineStatuses, loadMyMentalArtifacts, savePurposeStatement, saveCueWords, saveSegmentStrategy } from "../actions";
import { MarkCompleteButton } from "./mark-complete-button";
import { ArtifactSaveForm } from "./artifact-save-form";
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

const ARTIFACT_LABELS: Record<string, { label: string; href: string; placeholder: string }> = {
  purpose_statement: { label: "Your Statement of Purpose", href: "/mental-training/goal-purpose-setting", placeholder: "Add your Statement of Purpose in Goal Setting & Motivation first." },
  cue_words: { label: "Your cue words", href: "/mental-training/self-talk-cue-development", placeholder: "Add your cue words in Self-Talk & Cue Development first." },
  segment_strategy: { label: "Your segment strategy", href: "/mental-training/segment-strategy", placeholder: "Add a segment strategy in Segment Strategy first." },
};

export default async function MentalRoutinePage({ params }: { params: Promise<{ routine: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login");

  const { routine: routineKey } = await params;
  const routine = getMentalRoutine(routineKey);
  if (!routine) notFound();

  const skill = getMentalSkill(routine.skillKey);
  // Independent reads (status and artifacts are two different tables,
  // neither depends on the other's result) -- fetched in parallel rather
  // than as two sequential round trips, since this runs on every single
  // skill-page navigation.
  const [statuses, myArtifacts] = await Promise.all([loadMentalRoutineStatuses(), loadMyMentalArtifacts()]);
  const status = statuses.find((s) => s.routineKey === routine.key);
  const lastPracticedAt = status?.lastCompletedAt ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const alreadyPracticedToday = lastPracticedAt != null && lastPracticedAt.slice(0, 10) === today;

  const existingArtifact = routine.artifactType ? myArtifacts[routine.artifactType] : null;

  return (
    <Container variant="dashboard">
      <div className="py-10">
        <BackLink href="/mental-training">Mental Training</BackLink>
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

        {routine.key === "race-preparation" ? (
          <div className="mt-6 space-y-2 rounded-control border border-black/10 p-4 dark:border-white/10">
            <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
              What you&rsquo;ve already saved
            </p>
            {(["purpose_statement", "cue_words", "segment_strategy"] as const).map((type) => {
              const artifact = myArtifacts[type];
              const meta = ARTIFACT_LABELS[type];
              return (
                <div key={type}>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">{meta.label}</p>
                  {artifact ? (
                    <p className="text-sm whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">{artifact.content}</p>
                  ) : (
                    <Link href={meta.href} className={`text-sm ${textLinkClass}`}>
                      {meta.placeholder}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        <section className="mt-8">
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

        <div className="mt-8">
          {routine.artifactType === "purpose_statement" ? (
            <ArtifactSaveForm
              label="Your Statement of Purpose"
              placeholder="Write, without editing, about why it has to be you chasing this goal."
              initialContent={existingArtifact?.content ?? ""}
              hasContextLabel
              contextLabelPrompt="Which training block or goal race is this for? (optional)"
              initialContextLabel={existingArtifact?.contextLabel ?? ""}
              action={savePurposeStatement}
            />
          ) : routine.artifactType === "cue_words" ? (
            <ArtifactSaveForm
              label="Your cue words"
              placeholder="e.g. smooth (early), strong (middle), finish (late)"
              initialContent={existingArtifact?.content ?? ""}
              hasContextLabel={false}
              initialContextLabel=""
              action={saveCueWords}
            />
          ) : routine.artifactType === "segment_strategy" ? (
            <ArtifactSaveForm
              label="Your segment strategy"
              placeholder="Write your mental plan for each segment of the session."
              initialContent={existingArtifact?.content ?? ""}
              hasContextLabel
              initialContextLabel={existingArtifact?.contextLabel ?? ""}
              action={saveSegmentStrategy}
            />
          ) : (
            <MarkCompleteButton routineKey={routine.key} alreadyPracticedToday={alreadyPracticedToday} />
          )}
        </div>
      </div>
    </Container>
  );
}
