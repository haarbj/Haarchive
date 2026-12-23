"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { getPhaseTypeAccent, phaseWeekCount } from "@/lib/private-coaching/training-phases";
import { DAY_TYPE_BORDER_CLASSES } from "@/lib/private-coaching/day-type-visuals";
import { getWorkoutDisplayLabel } from "@/lib/private-coaching/workout-status";
import { totalDrafts, type GroupPhaseSection, type GroupWeekInfo } from "@/lib/private-coaching/group-schedule";
import { formatDate } from "@/lib/format";
import { publishWorkoutsForGroup } from "./actions";
import { InlineConfirmButton } from "@/components/ui/inline-confirm-button";
import type { GroupAssignMember } from "../assign-program/assign-program-group-actions";

export type { GroupPhaseSection, GroupDayInfo, GroupWeekInfo } from "@/lib/private-coaching/group-schedule";

// The group-wide equivalent of Phase View's "Publish phase/week" buttons
// (see that file's own header) -- read-only roadmap plus publish-only
// actions. Editing a phase, assigning a program, deleting workouts, and
// every other single-athlete concern still only happens on that athlete's
// own schedule page; this page's entire job is publishing the same date
// range across every member at once. Day-level publish is reached by
// expanding a week (native <details>, same no-JS-required pattern as
// PhaseExplainer) rather than a separate page, so phase/week/day are all
// one click apart without a third route to build and maintain.
export type ExcludedMember = { athleteId: string; name: string; reasons: string[]; draftCount: number };

export function GroupScheduleView({
  members,
  sections,
  excluded,
  phaseLabelMismatchNames,
}: {
  members: GroupAssignMember[];
  sections: GroupPhaseSection[];
  excluded: ExcludedMember[];
  phaseLabelMismatchNames: string[];
}) {
  const router = useRouter();
  const [publishError, setPublishError] = useState<string | null>(null);
  const nameById = new Map(members.map((m) => [m.athleteId, m.name]));

  async function publish(byAthlete: Record<string, string[]>) {
    setPublishError(null);
    const result = await publishWorkoutsForGroup(byAthlete);
    if (result.error) {
      setPublishError(result.error);
      return;
    }
    if (result.failed && result.failed.length > 0) {
      setPublishError(
        result.failed.map((f) => `${nameById.get(f.athleteId) ?? f.athleteId}: ${f.error}`).join("; "),
      );
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {excluded.length > 0 ? (
        <div className="rounded-control border border-amber-600/30 bg-amber-50 p-3 text-sm dark:border-amber-400/30 dark:bg-amber-950/30">
          <p className="font-semibold text-amber-900 dark:text-amber-200">
            {excluded.length} athlete{excluded.length === 1 ? "" : "s"} excluded from group publish -- schedule doesn&rsquo;t
            match the reference
          </p>
          <ul className="mt-2 space-y-2">
            {excluded.map((member) => (
              <li key={member.athleteId} className="text-amber-900/90 dark:text-amber-200/90">
                <span className="font-medium">{member.name}</span>
                {": "}
                {member.reasons.join(" ")}
                {member.draftCount > 0 ? (
                  <span> {member.draftCount} draft{member.draftCount === 1 ? "" : "s"} still need publishing.</span>
                ) : null}{" "}
                <Link
                  href={`/coaching/athletes/${member.athleteId}/schedule`}
                  className="font-semibold underline decoration-amber-600/40 underline-offset-2 hover:decoration-amber-600"
                >
                  Publish {member.name} individually
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {phaseLabelMismatchNames.length > 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Note: {phaseLabelMismatchNames.join(", ")} share{phaseLabelMismatchNames.length === 1 ? "s" : ""} these dates but
          {phaseLabelMismatchNames.length === 1 ? " is" : " are"} on a differently labeled phase -- the phase name/type
          shown below is the reference&rsquo;s own, not necessarily theirs.
        </p>
      ) : null}

      {sections.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-300">No phases set up for this group yet.</p>
      ) : null}

      {publishError ? <p className="text-sm text-red-600 dark:text-red-400">{publishError}</p> : null}

      {sections.map((section, i) =>
        section.kind === "phase" ? (
          <div key={section.phase.id}>
            <div className={`border-l-4 pl-3 ${DAY_TYPE_BORDER_CLASSES[getPhaseTypeAccent(section.phase.phaseType)]}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold tracking-wide text-zinc-900 uppercase dark:text-white">
                  {section.phase.phaseType}
                  {section.phase.name ? ` — ${section.phase.name}` : ""}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {formatDate(section.phase.startDate)} – {formatDate(section.phase.endDate)} · {phaseWeekCount(section.phase)}{" "}
                  week{phaseWeekCount(section.phase) === 1 ? "" : "s"}
                </p>
              </div>
              <PublishRow label="Publish phase" byAthlete={section.draftIdsByAthlete} onPublish={publish} />
            </div>
            <div className="mt-2 space-y-1.5">
              {section.weeks.map((week) => (
                <WeekRow key={week.week} week={week} onPublish={publish} />
              ))}
            </div>
          </div>
        ) : (
          <div key={`unphased-${i}`}>
            <p className="text-sm font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">Unphased</p>
            <div className="mt-2 space-y-1.5">
              {section.weeks.map((week) => (
                <WeekRow key={week.week} week={week} onPublish={publish} />
              ))}
            </div>
          </div>
        ),
      )}
    </div>
  );
}

function PublishRow({
  label,
  byAthlete,
  onPublish,
}: {
  label: string;
  byAthlete: Record<string, string[]>;
  onPublish: (byAthlete: Record<string, string[]>) => void;
}) {
  const { count, athletes } = totalDrafts(byAthlete);
  if (count === 0) return null;
  return (
    <div className="mt-1">
      <InlineConfirmButton
        action={() => onPublish(byAthlete)}
        confirmMessage={`Publish ${count} draft${count === 1 ? "" : "s"} across ${athletes} athlete${athletes === 1 ? "" : "s"}? They'll become visible to each athlete.`}
        label={`${label} · ${count} draft${count === 1 ? "" : "s"} (${athletes} athlete${athletes === 1 ? "" : "s"})`}
        pendingLabel="Publishing…"
        className="text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black disabled:opacity-50 dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
      />
    </div>
  );
}

function WeekRow({
  week,
  onPublish,
}: {
  week: GroupWeekInfo;
  onPublish: (byAthlete: Record<string, string[]>) => void;
}) {
  const { count, athletes } = totalDrafts(week.draftIdsByAthlete);
  return (
    <details className="group rounded-control border border-black/10 p-2 text-sm dark:border-white/10">
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        {week.positionLabel ? <span className="font-medium text-zinc-900 dark:text-white">{week.positionLabel}</span> : null}
        <span className={week.positionLabel ? "ml-2 text-zinc-500 dark:text-zinc-400" : "font-medium text-zinc-900 dark:text-white"}>
          {formatDate(week.week)}
        </span>
        {count > 0 ? (
          <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
            {count} draft{count === 1 ? "" : "s"} ({athletes} athlete{athletes === 1 ? "" : "s"})
          </span>
        ) : null}
      </summary>
      <div className="mt-2 space-y-2 border-l border-black/10 pl-3 dark:border-white/10">
        <PublishRow label="Publish week" byAthlete={week.draftIdsByAthlete} onPublish={onPublish} />
        <div className="space-y-1">
          {week.days.map((day) => {
            const dayTotal = totalDrafts(day.draftIdsByAthlete);
            return (
              <div key={day.date} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-zinc-600 dark:text-zinc-300">
                  {formatDate(day.date)}
                  {day.dayLabel ? (
                    <span className="ml-2 text-zinc-500 dark:text-zinc-400">
                      {getWorkoutDisplayLabel(day.dayLabel, null)}
                    </span>
                  ) : null}
                </span>
                {dayTotal.count > 0 ? (
                  <InlineConfirmButton
                    action={() => onPublish(day.draftIdsByAthlete)}
                    confirmMessage={`Publish ${dayTotal.count} draft${dayTotal.count === 1 ? "" : "s"} on ${formatDate(day.date)} across ${dayTotal.athletes} athlete${dayTotal.athletes === 1 ? "" : "s"}? They'll become visible to each athlete.`}
                    label={`Publish · ${dayTotal.count}`}
                    pendingLabel="Publishing…"
                    className="font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black disabled:opacity-50 dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}
