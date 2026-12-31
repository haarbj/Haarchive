// Goal-distance mismatch guard for program assignment (both the individual
// athlete flow, assign-program-actions.ts, and the group flow,
// assign-program-group-actions.ts, which loops the same per-athlete check).
// Advisory only, same spirit as onboarding.ts/mileageMatchCheck and this
// same form's own overlappingPhases warning -- never blocks an assignment,
// a coach may genuinely intend off-event training (a half athlete doing a
// marathon-framework base build, a tune-up race, etc.).

import { GOAL_DISTANCES } from "@/app/(app)/(protected)/dashboard/form-constants";
import { predictRaceTime } from "@/lib/coaching-engine";

// training_programs.event_distance is free text (its own migration's
// comment: "the vocabulary is a coach's, not this platform's"), but every
// real value ever actually set anywhere in this codebase -- the five
// seeded marathon frameworks and the half-v3/v4 library (framework-seed.ts's
// own raw.distance passthrough: "marathon"/"half-marathon"/"10k"), the 5K
// Crash Course ("5k"), the race lead-in program (race-lead-in.ts:
// "marathon"), and the post-marathon recovery program (post-race.ts:
// "marathon") -- is one of exactly these four. An unrecognized value (a
// coach-authored program that typed something else, or left it unset)
// can't be mapped to a goal distance, so the mismatch check is skipped
// for it rather than guessing which distance was meant.
const EVENT_DISTANCE_LABELS: Record<string, string> = {
  marathon: "Marathon",
  "half-marathon": "Half Marathon",
  "10k": "10K",
  "5k": "5K",
};

/** The program's own event_distance, resolved to the display label (e.g. "Half Marathon") a coach-facing warning should use -- null when event_distance is null/unset or isn't one of the recognized values above. */
export function eventDistanceLabel(eventDistance: string | null): string | null {
  if (!eventDistance) return null;
  return EVENT_DISTANCE_LABELS[eventDistance.trim().toLowerCase()] ?? null;
}

/** The program's own event_distance, resolved to the exact meters value this platform's goal-distance picker (GOAL_DISTANCES) uses for the same named distance -- null when event_distance is null/unset or isn't one of the recognized values above. */
export function eventDistanceMeters(eventDistance: string | null): number | null {
  const label = eventDistanceLabel(eventDistance);
  if (!label) return null;
  return GOAL_DISTANCES.find((d) => d.label === label)?.meters ?? null;
}

/**
 * The GOAL_DISTANCES entry nearest a raw distance_m -- NOT an exact-match
 * lookup. A goal's own distance_m is written from more than one source
 * over this platform's history (confirmed on real staging data: a Half
 * Marathon goal stored as 21098 while GOAL_DISTANCES itself says 21097,
 * same half-meter rounding discrepancy race-distances.ts's own 42195/2 =
 * 21097.5 produces depending on which direction it's rounded), so an exact
 * `=== ` comparison on raw meters would misreport a goal as "mismatched"
 * against the very event it's actually for. The six GOAL_DISTANCES entries
 * are thousands of meters apart, so nearest-neighbor is always unambiguous
 * in practice -- this is normalizing which of six known distances a number
 * represents, not inventing a fuzzy-match threshold for a judgment call.
 */
function nearestGoalDistance(distanceM: number): (typeof GOAL_DISTANCES)[number] {
  return GOAL_DISTANCES.reduce((best, d) => (Math.abs(d.meters - distanceM) < Math.abs(best.meters - distanceM) ? d : best));
}

/** A goal's own distance_m, read back as GOAL_DISTANCES' own label for the nearest recognized distance (see nearestGoalDistance). */
export function goalDistanceLabel(distanceM: number): string {
  return nearestGoalDistance(distanceM).label;
}

/**
 * True only when the program's event distance resolves to a known label
 * AND it differs from the nearest label the goal's own distance_m resolves
 * to (see nearestGoalDistance -- never a raw-meters equality check, which
 * real data shows is too brittle). Only the PROGRAM side can fail to
 * resolve at all (an exempt program, a program with no event_distance, or
 * one typed outside the recognized set), in which case this returns false
 * rather than guessing which distance was meant.
 */
export function isGoalProgramDistanceMismatch(input: { programEventDistance: string | null; goalDistanceM: number }): boolean {
  const programLabel = eventDistanceLabel(input.programEventDistance);
  if (programLabel == null) return false;
  return nearestGoalDistance(input.goalDistanceM).label !== programLabel;
}

export type ImpliedPacePlausibility = {
  implausible: boolean;
  predictedTimeS: number;
  /** e.g. "Peachtree 10K · Jul 4, 2026" -- the "shown transparently" requirement, same as pace-reference.ts's own sourceLabel. */
  predictedFromRaceLabel: string;
};

/**
 * Whether a stated goal time is slower or faster than this athlete's most
 * recent race result predicts at the goal distance, via the same
 * Riegel-exponent race-equivalence predictRaceTime already uses elsewhere
 * on this platform (pace-reference.ts's resolvePaceReference). "Implausible"
 * is deliberately the one clean, parameter-free bar available here --
 * stated goal time faster than what the athlete's own most recent evidence
 * predicts they can currently run -- not an invented percentage/fudge
 * factor on top of it. Returns null (not flagged, not cleared) when there's
 * no recent race result to project from at all -- there is nothing to
 * check it against, which is a different state from "checked and fine."
 */
export function checkImpliedGoalPacePlausibility(input: {
  goalDistanceM: number;
  goalTimeS: number;
  mostRecentRace: { raceName: string; raceDate: string; distanceM: number; finishTimeS: number } | null;
}): ImpliedPacePlausibility | null {
  if (!input.mostRecentRace) return null;
  const predictedTimeS = predictRaceTime(input.mostRecentRace.distanceM, input.mostRecentRace.finishTimeS, input.goalDistanceM);
  return {
    implausible: input.goalTimeS < predictedTimeS,
    predictedTimeS,
    predictedFromRaceLabel: `${input.mostRecentRace.raceName} · ${input.mostRecentRace.raceDate}`,
  };
}

export type GoalProgramAdvisory = {
  athleteId: string;
  athleteName: string;
  goalRaceName: string;
  goalDistanceLabel: string;
  /** Null when the goal has no stated time -- a bare distance/date goal is common and not itself a problem. */
  goalTimeLabel: string | null;
  programEventLabel: string;
  distanceMismatch: boolean;
  /** Set only when a goal time is stated, a recent race result exists to project from, AND that projection says the goal is faster than current evidence supports. */
  impliedPaceImplausible?: { predictedTimeLabel: string; predictedFromRaceLabel: string };
};

/** One line of copy per flagged athlete -- the exact wording previewProgramAssignment/the assign forms render, named athlete + goal distance/time + program event + the mismatch, per the task's own "warning names..." requirement. */
export function formatGoalProgramWarning(advisory: GoalProgramAdvisory): string {
  const goalPart = advisory.goalTimeLabel
    ? `${advisory.goalDistanceLabel} in ${advisory.goalTimeLabel} (${advisory.goalRaceName})`
    : `${advisory.goalDistanceLabel} (${advisory.goalRaceName})`;
  const parts: string[] = [];
  if (advisory.distanceMismatch) {
    parts.push(`${advisory.athleteName}'s active goal is ${goalPart}, but this program builds toward ${advisory.programEventLabel}.`);
  }
  if (advisory.impliedPaceImplausible) {
    parts.push(
      `Their stated goal time is faster than their most recent race (${advisory.impliedPaceImplausible.predictedFromRaceLabel}) predicts -- that race projects to about ${advisory.impliedPaceImplausible.predictedTimeLabel} at this distance.`,
    );
  }
  return parts.join(" ");
}
