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
  session_slot: string | null;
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

// --- Divergence check -------------------------------------------------
//
// Group assignment guarantees every member starts out on identical dates,
// but nothing keeps them that way after the fact: an individual realign
// for injury, a late join, a solo phase edit, or a resync from a
// different program can all drift one member's calendar away from the
// reference's. Bucketing by raw date overlap (above) never notices this
// -- a shifted member's real "week 1" workouts just land in whatever
// reference bucket their dates happen to fall into, silently mislabeled,
// and workouts outside the reference's own date range never appear in
// any bucket at all. This section detects that drift structurally
// (dates, phase boundaries, AM/PM slot) so the page can exclude a
// diverged member from group publish rather than publish the wrong
// period for them -- see group-schedule-view.tsx's warning UI.
//
// Deliberately content-blind: distance, long-run caps, coach notes,
// completed status, and draft-vs-published are never part of this
// comparison. Two members scheduled on the same dates with different
// workout content are still "aligned" for publishing purposes -- that's
// the entire point of a shared calendar with individualized content.

// The first member (by the group's own member order) who actually has a
// phase on file -- skips an unassigned member rather than picking them
// and rendering an empty/misleading roadmap. Shared by the page (to pick
// the reference) and this test file, so the two can't silently drift.
export function pickReferenceAthleteId(athleteIdsInOrder: string[], phasesByAthlete: Record<string, TrainingPhase[]>): string | null {
  for (const id of athleteIdsInOrder) {
    if ((phasesByAthlete[id] ?? []).length > 0) return id;
  }
  return null;
}

export type MemberScheduleSignature = {
  athleteId: string;
  /** This athlete's OWN phase rows, sorted by start date -- never the
   * reference's. A member's phases can exist and still differ from the
   * reference's in boundary dates, phase type, or name. */
  phases: TrainingPhase[];
  /** One entry per (date, AM/PM slot) this athlete has an actual
   * scheduled_workouts row for, regardless of its published_at status --
   * structure is about which days/slots exist, not what's in them or
   * whether it's already published. */
  dateSlots: Set<string>;
};

function dateSlotKey(date: string, slot: string | null): string {
  return `${date}|${slot ?? ""}`;
}

export function buildMemberSignatures(
  athleteIds: string[],
  phasesByAthlete: Record<string, TrainingPhase[]>,
  workoutRows: GroupWorkoutRow[],
): MemberScheduleSignature[] {
  const dateSlotsByAthlete: Record<string, Set<string>> = {};
  for (const id of athleteIds) dateSlotsByAthlete[id] = new Set();
  for (const row of workoutRows) {
    (dateSlotsByAthlete[row.athlete_id] ??= new Set()).add(dateSlotKey(row.scheduled_date, row.session_slot));
  }
  return athleteIds.map((athleteId) => ({
    athleteId,
    phases: [...(phasesByAthlete[athleteId] ?? [])].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    dateSlots: dateSlotsByAthlete[athleteId] ?? new Set(),
  }));
}

function datesOnly(dateSlots: Set<string>): string[] {
  const dates = new Set<string>();
  for (const key of dateSlots) dates.add(key.split("|")[0]);
  return [...dates].sort();
}

function daysSinceEpoch(date: string): number {
  return Math.round(new Date(`${date}T00:00:00Z`).getTime() / 86_400_000);
}

// A uniform day offset across every date, in the SAME ORDER (not just
// the same count) -- so an athlete who dropped one week in the middle
// and kept the rest aligned is correctly reported as "missing a week,"
// never misread as "shifted."
function detectConsistentShift(referenceDateSlots: Set<string>, otherDateSlots: Set<string>): number | null {
  const refDates = datesOnly(referenceDateSlots);
  const otherDates = datesOnly(otherDateSlots);
  if (refDates.length === 0 || refDates.length !== otherDates.length) return null;
  const diffs = refDates.map((d, i) => daysSinceEpoch(otherDates[i]) - daysSinceEpoch(d));
  const first = diffs[0];
  if (first === 0) return null;
  return diffs.every((d) => d === first) ? first : null;
}

export type MemberAlignment =
  | { athleteId: string; aligned: true; phaseLabelMismatch: boolean }
  | { athleteId: string; aligned: false; reasons: string[] };

// Phase-boundary and date-set divergence exclude a member from group
// publish (see the module header). A phase LABEL mismatch (same start/
// end dates, different phase_type or name -- e.g. two members on
// different programs that happen to share a calendar) does not exclude
// them, since publishing is date-bucketed, not label-dependent -- it's
// surfaced instead as a non-blocking note so the roadmap doesn't claim a
// shared phase identity that isn't actually there.
export function computeMemberAlignment(
  referenceAthleteId: string,
  signatures: MemberScheduleSignature[],
): MemberAlignment[] {
  const reference = signatures.find((s) => s.athleteId === referenceAthleteId);
  if (!reference) {
    return signatures.map((s) => ({ athleteId: s.athleteId, aligned: false, reasons: ["No reference schedule available."] }));
  }

  return signatures.map((sig) => {
    if (sig.athleteId === referenceAthleteId) {
      return { athleteId: sig.athleteId, aligned: true, phaseLabelMismatch: false };
    }

    if (sig.phases.length === 0) {
      return { athleteId: sig.athleteId, aligned: false, reasons: ["No training phase assigned yet."] };
    }

    const reasons: string[] = [];
    let phaseLabelMismatch = false;
    const boundaryMismatch =
      sig.phases.length !== reference.phases.length ||
      sig.phases.some((p, i) => p.startDate !== reference.phases[i].startDate || p.endDate !== reference.phases[i].endDate);
    if (sig.phases.length === reference.phases.length) {
      phaseLabelMismatch = sig.phases.some(
        (p, i) => p.phaseType !== reference.phases[i].phaseType || (p.name ?? "") !== (reference.phases[i].name ?? ""),
      );
    }
    if (boundaryMismatch) reasons.push("Phase boundaries differ from the reference schedule.");

    const missing = [...reference.dateSlots].filter((d) => !sig.dateSlots.has(d));
    const extra = [...sig.dateSlots].filter((d) => !reference.dateSlots.has(d));
    if (missing.length > 0 || extra.length > 0) {
      const shift = detectConsistentShift(reference.dateSlots, sig.dateSlots);
      if (shift !== null) {
        reasons.push(`Schedule is shifted ${Math.abs(shift)} day${Math.abs(shift) === 1 ? "" : "s"} ${shift > 0 ? "later" : "earlier"} than the reference schedule.`);
      } else if (missing.length > 0 && extra.length === 0) {
        reasons.push(`Missing ${missing.length} workout day${missing.length === 1 ? "" : "s"} that the reference schedule has.`);
      } else if (extra.length > 0 && missing.length === 0) {
        reasons.push(`Has ${extra.length} extra workout day${extra.length === 1 ? "" : "s"} beyond the reference schedule.`);
      } else {
        reasons.push("Schedule dates don't match the reference schedule.");
      }
    }

    if (reasons.length > 0) return { athleteId: sig.athleteId, aligned: false, reasons };
    return { athleteId: sig.athleteId, aligned: true, phaseLabelMismatch };
  });
}
