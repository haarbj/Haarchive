import { mostRecentMonday } from "@/lib/week";
import { buildRoadmapSections, weeksInPhase, type TrainingPhase } from "@/lib/private-coaching/training-phases";

// Pure bucketing logic behind the group schedule page's Publish phase/
// week/day buttons -- pulled out of the page itself (a Server Component)
// so it's unit-testable the same way every other piece of real logic in
// this codebase is, rather than only exercisable by rendering the page.
//
// Every member of a group is assigned the same program/variant/phase/
// anchor together (see assign-program-group-actions.ts's own header), so
// one reference athlete's phases define the date ranges every other
// member's workouts are bucketed against -- this function never assumes
// a non-reference member's OWN phases line up; it buckets purely by date
// overlap with the reference phases.

export type GroupWorkoutRow = {
  id: string;
  athlete_id: string;
  scheduled_date: string;
  published_at: string | null;
  day_label: string | null;
};

export type GroupDayInfo = {
  date: string;
  dayLabel: string | null;
  draftIdsByAthlete: Record<string, string[]>;
};

export type GroupWeekInfo = {
  week: string;
  positionLabel: string | null;
  draftIdsByAthlete: Record<string, string[]>;
  days: GroupDayInfo[];
};

export type GroupPhaseSection =
  | { kind: "phase"; phase: TrainingPhase; draftIdsByAthlete: Record<string, string[]>; weeks: GroupWeekInfo[] }
  | { kind: "unphased"; weeks: GroupWeekInfo[] };

function addDaysIso(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function mondayOfDate(date: string): string {
  return mostRecentMonday(new Date(`${date}T00:00:00Z`));
}

export function buildGroupScheduleSections(referencePhases: TrainingPhase[], workoutRows: GroupWorkoutRow[]): GroupPhaseSection[] {
  const sections = buildRoadmapSections(referencePhases);

  const draftIdsByDayByAthlete: Record<string, Record<string, string[]>> = {};
  const draftIdsByWeekByAthlete: Record<string, Record<string, string[]>> = {};
  const draftIdsByPhaseByAthlete: Record<string, Record<string, string[]>> = {};
  const dayLabelByDate: Record<string, string | null> = {};

  for (const row of workoutRows) {
    if (row.day_label != null && dayLabelByDate[row.scheduled_date] == null) {
      dayLabelByDate[row.scheduled_date] = row.day_label;
    }
    if (row.published_at != null) continue;

    (draftIdsByDayByAthlete[row.scheduled_date] ??= {});
    (draftIdsByDayByAthlete[row.scheduled_date][row.athlete_id] ??= []).push(row.id);

    const week = mondayOfDate(row.scheduled_date);
    (draftIdsByWeekByAthlete[week] ??= {});
    (draftIdsByWeekByAthlete[week][row.athlete_id] ??= []).push(row.id);

    const phase = referencePhases.find((p) => row.scheduled_date >= p.startDate && row.scheduled_date <= p.endDate);
    if (phase) {
      (draftIdsByPhaseByAthlete[phase.id] ??= {});
      (draftIdsByPhaseByAthlete[phase.id][row.athlete_id] ??= []).push(row.id);
    }
  }

  function buildWeek(week: string, positionLabel: string | null): GroupWeekInfo {
    return {
      week,
      positionLabel,
      draftIdsByAthlete: draftIdsByWeekByAthlete[week] ?? {},
      days: Array.from({ length: 7 }, (_, i) => {
        const date = addDaysIso(week, i);
        return { date, dayLabel: dayLabelByDate[date] ?? null, draftIdsByAthlete: draftIdsByDayByAthlete[date] ?? {} };
      }),
    };
  }

  return sections.map((section) =>
    section.kind === "phase"
      ? {
          kind: "phase",
          phase: section.phase,
          draftIdsByAthlete: draftIdsByPhaseByAthlete[section.phase.id] ?? {},
          weeks: weeksInPhase(section.phase).map((week, index, all) => buildWeek(week, `Week ${index + 1} of ${all.length}`)),
        }
      : { kind: "unphased", weeks: section.weeks.map((week) => buildWeek(week, null)) },
  );
}

export function totalDrafts(byAthlete: Record<string, string[]>): { count: number; athletes: number } {
  const athletes = Object.values(byAthlete).filter((ids) => ids.length > 0).length;
  const count = Object.values(byAthlete).reduce((sum, ids) => sum + ids.length, 0);
  return { count, athletes };
}
