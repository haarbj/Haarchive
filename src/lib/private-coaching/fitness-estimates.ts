// An athlete's own, self-reported CURRENT fitness estimate (e.g. "I think
// I could run a 15:57 5K right now") -- see athlete_fitness_estimates'
// migration comment for the full distinction from race_results (a
// completed, dated race). Resolved live, at read time, exactly like
// pace_reference already is (getAthleteMostRecentRace/resolvePaceReference)
// -- never baked into a stored number, so an athlete updating their
// estimate mid-plan is reflected in every not-yet-completed pace-percent
// workout the next time it's read, without touching anything already
// completed.

import type { createClient } from "@/lib/db/server";
import { predictRaceTime } from "@/lib/coaching-engine";
import { computeProgramPaceTarget, type ProgramAthleteReferenceInputs } from "@/lib/private-coaching/program-generation";
import { PACE_REFERENCE_LABELS, type PaceReferenceKey, type AthleteMostRecentRace } from "@/lib/private-coaching/pace-reference";
import { MILE_METERS, metersFor } from "@/lib/race-distances";
import { formatClock } from "@/lib/running-format";
import { formatDateSafe, formatDate } from "@/lib/format";

export type AthleteFitnessEstimate = { referenceKey: PaceReferenceKey; estimatedTimeS: number; updatedAt: string };

type EstimateRow = { reference_key: PaceReferenceKey; estimated_time_s: number; updated_at: string };

// One row per reference_key -- "your current 5K estimate," not a history
// list (see the table's own migration comment) -- so this is a plain
// fetch-and-key, not a most-recent-wins reduction the way
// getAthleteMostRecentRace's own race_results query needs.
export async function getAthleteFitnessEstimates(
  supabase: Awaited<ReturnType<typeof createClient>>,
  athleteId: string,
): Promise<Partial<Record<PaceReferenceKey, AthleteFitnessEstimate>>> {
  const { data } = await supabase
    .from("athlete_fitness_estimates")
    .select("reference_key, estimated_time_s, updated_at")
    .eq("athlete_id", athleteId)
    .returns<EstimateRow[]>();

  const byKey: Partial<Record<PaceReferenceKey, AthleteFitnessEstimate>> = {};
  for (const row of data ?? []) {
    byKey[row.reference_key] = { referenceKey: row.reference_key, estimatedTimeS: row.estimated_time_s, updatedAt: row.updated_at };
  }
  return byKey;
}

// A total time (e.g. a 5K estimate's 15:57) is not the same unit
// computeProgramPaceTarget expects (seconds PER MILE) -- converted once,
// here, for every key that has a real distance (the 4 race-equivalent
// keys). A zone key (easy/steady/tempo/interval) has no fixed race
// distance to convert against, so it's simply never populated -- none of
// this platform's pace-percent prescriptions reference one anyway (see
// assign-program-actions.ts's own RACE_EQUIVALENT_KEYS comment).
function toReferenceSecondsByKey(estimates: Partial<Record<PaceReferenceKey, AthleteFitnessEstimate>>): ProgramAthleteReferenceInputs {
  const out: ProgramAthleteReferenceInputs = {};
  for (const [key, estimate] of Object.entries(estimates) as [PaceReferenceKey, AthleteFitnessEstimate][]) {
    let meters: number;
    try {
      meters = metersFor(key);
    } catch {
      continue;
    }
    out[key] = estimate.estimatedTimeS / (meters / MILE_METERS);
  }
  return out;
}

export type ResolvedPacePercent = { minSPerMi: number; maxSPerMi: number; sourceLabel: string; isCeiling?: boolean };

// The pace_percent_basis/min/max counterpart of resolvePaceReference --
// same shape, same "null means nothing to resolve yet" contract, so every
// consumer of a resolved pace (workout cards, the day view, step summaries)
// can treat a percent-of-estimate prescription and a named zone/race
// reference identically once resolved.
//
// percentMax is nullable -- a single-percentage prescription (Quality LR's
// own "Main @ 85% 5K pace", or any other point-value percent) is just as
// resolvable as a range; `percentMax ?? percentMin` is the whole fix (this
// used to require both, which is why a single percentage never showed a
// computed pace anywhere on the platform -- see the task's own Bug A).
// `isCeiling` (Very Easy/Recovery's Table 4.2 "at most N%", see
// easy-pace-table.ts) changes only the DISPLAY text below, never the
// underlying math -- the resolved number is still the one real boundary
// pace, just rendered as a floor-on-slowness ("or slower") instead of an
// exact target.
export function resolvePacePercent(
  basis: PaceReferenceKey,
  percentMin: number,
  percentMax: number | null,
  estimates: Partial<Record<PaceReferenceKey, AthleteFitnessEstimate>>,
  isCeiling = false,
): ResolvedPacePercent | null {
  const estimate = estimates[basis];
  if (!estimate) return null;
  const effectiveMax = percentMax ?? percentMin;
  const resolved = computeProgramPaceTarget(basis, percentMin, effectiveMax, toReferenceSecondsByKey(estimates));
  if (!resolved) return null;
  const percentText = isCeiling ? `≤${percentMin}%` : percentMin === effectiveMax ? `${percentMin}%` : `${percentMin}-${effectiveMax}%`;
  // updated_at is a timestamptz, not a plain date -- formatDateSafe handles
  // that (and a null/malformed value) without ever rendering "Invalid
  // Date"; when it can't produce a real date, the whole ", updated ..."
  // clause is omitted rather than shown broken.
  const updatedText = formatDateSafe(estimate.updatedAt);
  const sourceLabel = `${percentText} ${PACE_REFERENCE_LABELS[basis]} (est. ${formatClock(estimate.estimatedTimeS)}${updatedText ? `, updated ${updatedText}` : ""})`;
  return { minSPerMi: Math.round(resolved.min), maxSPerMi: Math.round(resolved.max), sourceLabel, isCeiling };
}

export type FitnessEstimateSuggestion = { timeS: number; sourceLabel: string };

// "Recompute" for a self-reported fitness estimate: not a new multiplier
// of its own, but the exact same race-equivalent projection
// (predictRaceTime, Pete Riegel's endurance equation, T2 = T1 x
// (D2/D1)^1.06) that resolvePaceReference already uses everywhere else a
// race-derived pace is shown on this platform -- so a 5K or marathon
// suggestion offered here can never drift from what the rest of the app
// would call that same athlete's predicted time. Returns one suggestion
// per race-equivalent key only (5k/marathon), and only when a race is on
// file; the athlete still has to apply it (never auto-written), the same
// "offer, don't overwrite" pattern athlete-pace-zone-table.tsx's own
// applySuggestion already uses for a predicted reference pace.
export function suggestFitnessEstimateFromRace(
  key: "5k" | "marathon",
  race: AthleteMostRecentRace | null,
): FitnessEstimateSuggestion | null {
  if (!race) return null;
  const targetMeters = metersFor(key);
  const timeS = Math.round(predictRaceTime(race.distanceM, race.finishTimeS, targetMeters));
  return { timeS, sourceLabel: `${race.raceName} · ${formatDate(race.raceDate)}` };
}
