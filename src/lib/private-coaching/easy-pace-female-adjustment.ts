// The assignment-time half of the female sub-LT1 pace adjustment
// (easy-pace-table.ts holds the actual percentages). resolveProgramGeneration
// (program-generation.ts) stays athlete-agnostic by design -- it has no
// athlete id or sex in its input at all -- so this runs as a separate,
// explicit post-processing pass over its OUTPUT, applied by the caller
// that actually knows which athlete is being assigned
// (assign-program-actions.ts's loadResolvedGeneration and
// loadPhaseResyncGeneration, both of which call this right before
// building the RPC payload, so the coach's own preview already shows the
// adjusted numbers before confirming).
//
// This re-derives each eligible day's percent from scratch via
// tableEasyPacePercentForDayLabel, the exact same function the backfill
// script uses -- it never reads "what the template said" and adds 3 to
// it, so a day whose template value is somehow already non-standard still
// ends up at the correct female-adjusted number, not a double-adjusted one.
import { phaseBasisFor, tableEasyPacePercentForDayLabel, EASY_TABLE_DAY_LABELS } from "./easy-pace-table";
import type { ResolvedProgramDay, ResolvedProgramPhase } from "./program-generation";

function basisForDate(date: string, phases: Pick<ResolvedProgramPhase, "phaseKey" | "startDate" | "endDate">[]): ReturnType<typeof phaseBasisFor> {
  const phase = phases.find((p) => date >= p.startDate && date <= p.endDate);
  return phaseBasisFor(phase?.phaseKey ?? "");
}

/**
 * `isFemale` is false for male/unspecified/no-value -- every existing
 * caller that hasn't been updated, and every male/unknown athlete, gets
 * back the exact same days it was given (byte-identical, verified by
 * tests), never a drifted or re-ordered copy.
 */
export function applyFemaleEasyPaceAdjustment(
  days: ResolvedProgramDay[],
  phases: Pick<ResolvedProgramPhase, "phaseKey" | "startDate" | "endDate">[],
  isFemale: boolean,
): ResolvedProgramDay[] {
  if (!isFemale) return days;

  return days.map((day) => {
    if (!day.dayLabel || !EASY_TABLE_DAY_LABELS.includes(day.dayLabel)) return day;
    const basis = basisForDate(day.scheduledDate, phases);
    const table = tableEasyPacePercentForDayLabel(day.dayLabel, basis, true);
    if (!table) return day;

    // Only a step that ALREADY carries a percent gets re-derived -- a
    // strides/interval sub-step with no percent at all (Easy + Strides'
    // own 8x20s step) is untouched, same rule the backfill and the seed
    // enrichment both already follow.
    const steps = day.steps.map((step) => {
      if (step.targetPacePercentBasis == null || step.targetPacePercentMin == null) return step;
      return { ...step, targetPacePercentBasis: table.basis, targetPacePercentMin: table.min, targetPacePercentMax: table.max };
    });

    // The day-level pacePercentBasis/min/max is just a promoted copy of
    // the highest-percent work step (deriveTopLevelPacePercent, see
    // program-generation.ts's own comment) -- re-derive it the same way
    // so the week-card/day headline agrees with the step it came from.
    // Only ever touched when it was already set; a day with no promoted
    // percent at all stays that way.
    const dayLevel = day.pacePercentBasis != null ? { pacePercentBasis: table.basis, pacePercentMin: table.min, pacePercentMax: table.max } : {};

    return { ...day, steps, ...dayLevel };
  });
}
