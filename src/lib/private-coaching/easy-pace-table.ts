// Davis Table 4.2 percentages for the easy-effort day types that never
// carry a stated percent in the frameworks' own prose (framework-structure.ts's
// own header: it only structures a step when the SOURCE TEXT states the
// number directly, and these day types' prose never does). Brody has
// explicitly authorized injecting Table 4.2's own numbers for exactly these
// day types -- a new, separate decision from framework-structure.ts's
// "never guess" policy, not an extension of it.
//
// General phase anchors to 5K pace; Supportive/Specific anchor to marathon
// pace -- phaseBasisFor is the one place that mapping lives, reused by both
// the seed-time enrichment and the live backfill so neither can drift from
// the other. Any phase this doesn't recognize (Base, Return to running,
// Return to training, or anything future) defaults to 5k, on the reasoning
// that every one of those is an early-build/recovery phase where an easy
// day is naturally aerobic-effort-anchored, not marathon-specific -- see
// the task's own Recovery addendum, which this default is what makes Jan
// 25's "Return to training" Recovery days resolve sensibly at all.
export type PaceBasis = "5k" | "marathon";

export function phaseBasisFor(phaseKey: string): PaceBasis {
  return phaseKey === "Supportive" || phaseKey === "Specific" ? "marathon" : "5k";
}

export type EasyTablePercent = {
  basis: PaceBasis;
  /** Always set. For a ceiling, this IS the ceiling value (the only number Davis gives); for a range, this is the low end. */
  min: number;
  /** Null for a ceiling (Davis gives no floor -- any slower is fine) or for Kenyan Progression's own wide single-step span, which is a real range, not a ceiling, so this is non-null there. */
  max: number | null;
  /** True only for Very Easy / Recovery -- "at most N%", rendered as "<pace> or slower", never an exact target or a range. */
  isCeiling: boolean;
};

const BANDS: Record<PaceBasis, { veryEasyCeiling: number; easy: [number, number]; moderate: [number, number]; strong: [number, number] }> = {
  "5k": { veryEasyCeiling: 50, easy: [50, 60], moderate: [65, 75], strong: [80, 85] },
  marathon: { veryEasyCeiling: 70, easy: [70, 80], moderate: [82, 90], strong: [95, 100] },
};

/**
 * Kenyan Progression: one main step carrying the full Easy-min-to-Strong-max
 * span (per Brody's own decision -- no segmentation; the progression shape
 * lives in the prose/notes, the step just needs the full effort range so a
 * computed pace range displays) -- General 50-85% 5K, Supportive/Specific
 * 70-100% MP.
 */
function kenyanProgressionRange(basis: PaceBasis): { min: number; max: number } {
  const band = BANDS[basis];
  return { min: band.easy[0], max: band.strong[1] };
}

/**
 * The one entry point both the seed-time enrichment and the live backfill
 * call. `dayLabel` is the day's already-classified label (classifyWorkoutTitle's
 * output at seed time, or the real stored scheduled_workouts.day_label at
 * backfill time) -- this function never classifies anything itself. Returns
 * null for any day type outside this fix's scope (quality sessions, off
 * days, intervals, etc. all keep whatever they already have).
 */
export function tableEasyPacePercentForDayLabel(dayLabel: string, basis: PaceBasis): EasyTablePercent | null {
  const band = BANDS[basis];
  switch (dayLabel) {
    case "Very Easy":
    case "Recovery":
      return { basis, min: band.veryEasyCeiling, max: null, isCeiling: true };
    case "Easy":
    case "Easy + Strides":
    case "Easy LR":
      return { basis, min: band.easy[0], max: band.easy[1], isCeiling: false };
    case "Moderate":
      return { basis, min: band.moderate[0], max: band.moderate[1], isCeiling: false };
    case "Strong":
      return { basis, min: band.strong[0], max: band.strong[1], isCeiling: false };
    case "Kenyan Progression Run": {
      const r = kenyanProgressionRange(basis);
      return { basis, min: r.min, max: r.max, isCeiling: false };
    }
    default:
      return null;
  }
}

/** The exact set of day labels this fix ever touches -- shared by the seed enrichment (to know which classifications are "coverable") and the backfill query/report. */
export const EASY_TABLE_DAY_LABELS: readonly string[] = [
  "Very Easy",
  "Recovery",
  "Easy",
  "Easy + Strides",
  "Easy LR",
  "Moderate",
  "Strong",
  "Kenyan Progression Run",
];

/**
 * A single shared gate for "does this day's percent mean a ceiling
 * (render as '<pace> or slower') rather than an exact target or range."
 * Day-type-driven, not value-driven -- Very Easy and Recovery are the only
 * two day types Table 4.2 gives a ceiling-only number for; every other
 * percent on the platform (including Kenyan Progression's own wide range)
 * is a real target/range and must never get the "or slower" treatment.
 */
export function isCeilingPaceDayLabel(dayLabel: string | null | undefined): boolean {
  return dayLabel === "Very Easy" || dayLabel === "Recovery";
}
