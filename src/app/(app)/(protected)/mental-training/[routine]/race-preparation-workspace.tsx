import Link from "next/link";

import { ArtifactSaveForm } from "./artifact-save-form";
import { GuidedPracticeLauncher } from "./guided-practice-launcher";
import { SegmentScaffoldForm } from "./segment-scaffold-form";
import {
  EVIDENCE_TIER_LABELS,
  RACE_PREPARATION,
  SEGMENT_STRATEGY,
  THOUGHT_REGULATION_IF_THEN,
  VISUALIZATION_PRACTICE,
  type MentalArtifactType,
} from "@/lib/mental-training/routines";
import {
  RACE_ANXIETY_EVIDENCE,
  RACE_ANXIETY_LEARN,
  RACE_ANXIETY_PRACTICE,
  RACE_ANXIETY_SCOPE_BOUNDARY,
} from "@/lib/mental-training/race-preparation-content";
import type { MentalArtifact } from "@/lib/mental-training/status";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { textLinkClass } from "@/components/ui/text-link";

type SaveArtifactResult = { error?: string; practiceEventId?: string };

// Prompt 5 Section 1: Race Preparation is an application layer, not a
// standalone skill, so it never gets a single linear Guided Practice. It
// gets this instead: eight independently enterable components, each a
// collapsed <details> opened on its own (no mandatory order, no
// completion checklist, no progress percentage), reading from and
// writing to the exact same artifacts every other skill page already
// owns -- nothing here is a second copy of the Statement of Purpose, cue
// words, segment strategy, or contingency plans.
export function RacePreparationWorkspace({
  artifacts,
  savePurposeStatementAction,
  saveCueWordsAction,
  saveIfThenPlanAction,
}: {
  artifacts: Record<MentalArtifactType, MentalArtifact | null>;
  savePurposeStatementAction: (content: string, contextLabel: string | null) => Promise<SaveArtifactResult>;
  saveCueWordsAction: (content: string) => Promise<SaveArtifactResult>;
  saveIfThenPlanAction: (content: string, contextLabel: string | null) => Promise<SaveArtifactResult>;
}) {
  const nightBefore = RACE_PREPARATION.rehearse.filter((exercise) => exercise.title.startsWith("Night before"));
  const morningOf = RACE_PREPARATION.rehearse.find((exercise) => exercise.title === "Morning of");

  return (
    <div className="space-y-4">
      {/* The consolidated personal race-reference view: a read/assembly
          surface over the same four artifacts, not a new data model. */}
      <Card padding="md">
        <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Your race reference</p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Everything you&rsquo;ve saved elsewhere, assembled in one place to revisit before a race.
        </p>
        <div className="mt-3 space-y-3">
          <ReferenceRow label="Your Statement of Purpose" artifact={artifacts.purpose_statement} emptyHref="#race-and-purpose" emptyLabel="Not written yet. Add one below." />
          <ReferenceRow label="Your cue words" artifact={artifacts.cue_words} emptyHref="#personal-cue-words" emptyLabel="Not written yet. Add some below." />
          <ReferenceRow label="Your segment strategy" artifact={artifacts.segment_strategy} emptyHref="#segment-strategy" emptyLabel="Not written yet. Add one below." />
          <ReferenceRow label="Your contingency plan" artifact={artifacts.if_then_plan} emptyHref="#race-contingencies" emptyLabel="Not written yet. Add one below." />
        </div>
      </Card>

      <WorkspaceSection id="race-and-purpose" title="1. Race and purpose">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Your race plan should connect back to why you&rsquo;re chasing this goal at all, not just what you&rsquo;re trying to
          hit. Review or revise your Statement of Purpose here; saving it updates the same statement Goal Setting &amp;
          Motivation and Visualization both read.
        </p>
        <div className="mt-3">
          <ArtifactSaveForm
            label="Your Statement of Purpose"
            placeholder="Write, without editing, about why it has to be you chasing this goal."
            initialContent={artifacts.purpose_statement?.content ?? ""}
            hasContextLabel
            contextLabelPrompt="Which training block or goal race is this for? (optional)"
            initialContextLabel={artifacts.purpose_statement?.contextLabel ?? ""}
            action={savePurposeStatementAction}
          />
        </div>
      </WorkspaceSection>

      <WorkspaceSection id="visualization" title="2. Visualization">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          A short rehearsal of the actual race, including a moment you expect to be hard. This is the same practice
          Visualization &amp; Imagery uses on its own page.
        </p>
        {VISUALIZATION_PRACTICE.guidedPractice ? (
          <div className="mt-3">
            <GuidedPracticeLauncher
              routineKey={VISUALIZATION_PRACTICE.key}
              practiceName={VISUALIZATION_PRACTICE.name}
              script={VISUALIZATION_PRACTICE.guidedPractice}
            />
          </div>
        ) : null}
      </WorkspaceSection>

      <WorkspaceSection id="segment-strategy" title="3. Segment strategy">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Review or create your early/middle/late plan for this race. Saving it here updates the same segment strategy
          Segment Strategy&rsquo;s own page reads.
        </p>
        {SEGMENT_STRATEGY.segmentScaffold ? (
          <div className="mt-3">
            <SegmentScaffoldForm
              scaffold={SEGMENT_STRATEGY.segmentScaffold}
              initialContent={artifacts.segment_strategy?.content ?? ""}
              initialContextLabel={artifacts.segment_strategy?.contextLabel ?? ""}
            />
          </div>
        ) : null}
      </WorkspaceSection>

      <WorkspaceSection id="personal-cue-words" title="4. Personal cue words">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Select or revise the cue words you&rsquo;ll use during the race. This writes to the same cue words Self-Talk &amp;
          Cue Development&rsquo;s own page reads.
        </p>
        <div className="mt-3">
          <ArtifactSaveForm
            label="Your cue words"
            placeholder="e.g. smooth (early), strong (middle), finish (late)"
            initialContent={artifacts.cue_words?.content ?? ""}
            hasContextLabel={false}
            initialContextLabel=""
            action={saveCueWordsAction}
          />
        </div>
      </WorkspaceSection>

      <WorkspaceSection id="race-contingencies" title="5. Race contingencies">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Rehearse a response to a specific thing that could go wrong, before race day, using the same if-then format
          Thought Regulation &amp; If-Then Planning uses for training.
        </p>
        {THOUGHT_REGULATION_IF_THEN.guidedPractice ? (
          <div className="mt-3">
            <GuidedPracticeLauncher
              routineKey={THOUGHT_REGULATION_IF_THEN.key}
              practiceName="Write a race contingency plan"
              script={THOUGHT_REGULATION_IF_THEN.guidedPractice}
              initialSaveContent={artifacts.if_then_plan?.content ?? ""}
              initialContextLabel={artifacts.if_then_plan?.contextLabel ?? ""}
              saveAction={saveIfThenPlanAction}
            />
          </div>
        ) : null}
      </WorkspaceSection>

      <WorkspaceSection id="managing-race-anxiety" title="6. Managing race anxiety">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">{RACE_ANXIETY_LEARN}</p>
        <div className="mt-3 space-y-2 rounded-control border border-black/10 p-3 dark:border-white/10">
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">What the evidence says</p>
          {RACE_ANXIETY_EVIDENCE.map((claim, index) => (
            <div key={index}>
              <Badge tone={claim.tier === "strong" || claim.tier === "promising" ? "research" : "neutral"}>{EVIDENCE_TIER_LABELS[claim.tier]}</Badge>
              <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{claim.claim}</p>
              <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{claim.source}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-zinc-700 dark:text-zinc-300">{RACE_ANXIETY_PRACTICE}</p>
        <p className="mt-3 text-xs text-zinc-500 italic dark:text-zinc-400">{RACE_ANXIETY_SCOPE_BOUNDARY}</p>
      </WorkspaceSection>

      <WorkspaceSection id="night-before" title="7. The night before">
        <div className="space-y-3">
          {nightBefore.map((exercise) => (
            <div key={exercise.title}>
              <h3 className="font-semibold text-zinc-900 dark:text-white">
                {exercise.title}
                <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">{exercise.durationLabel}</span>
              </h3>
              <p className="mt-1 text-zinc-700 dark:text-zinc-300">{exercise.body}</p>
              {exercise.source ? <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{exercise.source}</p> : null}
            </div>
          ))}
        </div>
      </WorkspaceSection>

      <WorkspaceSection id="race-morning" title="8. Race morning and race execution">
        <div className="space-y-4">
          <div>
            <h3 className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Race morning</h3>
            {morningOf ? (
              <div className="mt-2">
                <p className="text-zinc-700 dark:text-zinc-300">{morningOf.body}</p>
                {morningOf.source ? <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{morningOf.source}</p> : null}
              </div>
            ) : null}
          </div>
          <div>
            <h3 className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Race execution</h3>
            <p className="mt-2 text-zinc-700 dark:text-zinc-300">
              Once the race starts, lean on what you rehearsed above rather than deciding anything new: your segment
              strategy for pacing, your cue words when it gets hard, and your contingency plans if something specific
              goes wrong. If a moment during the race calls for interpreting discomfort itself (is this expected
              exertion, or something else), that distinction is covered on its own page.
            </p>
            <p className="mt-2 text-sm">
              <Link href="/mental-training/responding-to-adversity" className={textLinkClass}>
                Responding to Adversity
              </Link>
            </p>
          </div>
        </div>
      </WorkspaceSection>
    </div>
  );
}

function ReferenceRow({
  label,
  artifact,
  emptyHref,
  emptyLabel,
}: {
  label: string;
  artifact: MentalArtifact | null;
  emptyHref: string;
  emptyLabel: string;
}) {
  return (
    <div>
      <p className="text-sm font-semibold text-zinc-900 dark:text-white">{label}</p>
      {artifact ? (
        <p className="text-sm whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">{artifact.content}</p>
      ) : (
        <Link href={emptyHref} className={`text-sm ${textLinkClass}`}>
          {emptyLabel}
        </Link>
      )}
    </div>
  );
}

function WorkspaceSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <details id={id} className="scroll-mt-20 rounded-control border border-black/10 p-4 dark:border-white/10">
      <summary className="cursor-pointer text-sm font-semibold text-zinc-900 dark:text-white">{title}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
