import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { loadGroupMembersForAssign } from "../assign-program/assign-program-group-actions";
import type { TrainingPhase } from "@/lib/private-coaching/training-phases";
import { buildGroupScheduleSections, type GroupWorkoutRow } from "@/lib/private-coaching/group-schedule";
import { GroupScheduleView } from "./group-schedule-view";
import { BackLink } from "@/components/ui/back-link";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";

export const metadata: Metadata = {
  title: "Group Schedule",
  robots: { index: false, follow: false },
};

type PhaseRow = {
  id: string;
  athlete_id: string;
  phase_type: string;
  name: string | null;
  start_date: string;
  end_date: string;
  goal_id: string | null;
  notes: string | null;
  explainer: string | null;
  source_program_id: string | null;
  source_program_phase_definition_id: string | null;
};

export default async function GroupSchedulePage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const session = await getAppSession();
  if (!session?.isPrivateCoach) redirect("/coaching");

  const loaded = await loadGroupMembersForAssign(groupId);
  if (loaded.error || !loaded.members) {
    return (
      <Container variant="content">
        <BackLink href="/coaching/roster">Roster</BackLink>
        <Heading>Schedule</Heading>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">{loaded.error ?? "Group not found."}</p>
      </Container>
    );
  }
  const members = loaded.members;
  if (members.length === 0) {
    return (
      <Container variant="content">
        <BackLink href="/coaching/roster">Roster</BackLink>
        <Heading>Schedule for {loaded.groupName}</Heading>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">This group has no athletes yet.</p>
      </Container>
    );
  }

  const supabase = await createClient();
  const athleteIds = members.map((m) => m.athleteId);

  const { data: phaseRows } = await supabase
    .from("training_phases")
    .select(
      "id, athlete_id, phase_type, name, start_date, end_date, goal_id, notes, explainer, source_program_id, source_program_phase_definition_id",
    )
    .in("athlete_id", athleteIds)
    .order("start_date")
    .returns<PhaseRow[]>();

  // Every member is assigned the same program/variant/phase/anchor config
  // together (see assign-program-group-actions.ts's own header), so their
  // phase breakdowns normally line up exactly. This page still only shows
  // ONE reference structure rather than trying to reconcile N athletes'
  // phase lists -- the first member (by the group's own member order) who
  // actually has phases on file. A member whose own calendar has since
  // drifted (an individual resync/edit) still gets included in every
  // phase/week/day's own draft count below, by real date overlap, not by
  // assuming their phases match the reference's ids.
  let referenceAthleteId: string | null = null;
  for (const member of members) {
    if ((phaseRows ?? []).some((p) => p.athlete_id === member.athleteId)) {
      referenceAthleteId = member.athleteId;
      break;
    }
  }

  if (!referenceAthleteId) {
    return (
      <Container variant="content">
        <BackLink href="/coaching/roster">Roster</BackLink>
        <Heading>Schedule for {loaded.groupName}</Heading>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">
          No one in this group has a training phase set up yet -- assign a program to the group first.
        </p>
      </Container>
    );
  }

  const referencePhases: TrainingPhase[] = (phaseRows ?? [])
    .filter((p) => p.athlete_id === referenceAthleteId)
    .map((p) => ({
      id: p.id,
      athleteId: p.athlete_id,
      phaseType: p.phase_type,
      name: p.name,
      startDate: p.start_date,
      endDate: p.end_date,
      goalId: p.goal_id,
      notes: p.notes,
      explainer: p.explainer,
      sourceProgramId: p.source_program_id,
      sourceProgramPhaseDefinitionId: p.source_program_phase_definition_id,
    }));

  const rangeStart = referencePhases.reduce((min, p) => (p.startDate < min ? p.startDate : min), referencePhases[0].startDate);
  const rangeEnd = referencePhases.reduce((max, p) => (p.endDate > max ? p.endDate : max), referencePhases[0].endDate);

  const { data: workoutRows } = await supabase
    .from("scheduled_workouts")
    .select("id, athlete_id, scheduled_date, published_at, day_label")
    .in("athlete_id", athleteIds)
    .gte("scheduled_date", rangeStart)
    .lte("scheduled_date", rangeEnd)
    .returns<GroupWorkoutRow[]>();

  const phaseSections = buildGroupScheduleSections(referencePhases, workoutRows ?? []);

  return (
    <Container variant="content">
      <BackLink href="/coaching/roster">Roster</BackLink>
      <Heading>Schedule for {loaded.groupName}</Heading>
      <p className="mt-4 max-w-xl text-sm text-zinc-600 dark:text-zinc-300">
        Shows {members.find((m) => m.athleteId === referenceAthleteId)?.name ?? "the group"}&rsquo;s own phase/week
        structure as the reference -- every member assigned together shares the same dates. Publishing a phase, week,
        or day publishes that same date range for every athlete in the group who has a draft in it.
      </p>
      <div className="mt-8">
        <GroupScheduleView members={members} sections={phaseSections} />
      </div>
    </Container>
  );
}
