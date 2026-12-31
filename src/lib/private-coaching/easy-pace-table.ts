// Davis Table 4.2 percentages for the easy-effort day types that never
// carry a stated percent in the frameworks' own prose (framework-structure.ts's
// own header: it only structures a step when the SOURCE TEXT states the
// number directly, and these day types' prose never does). Brody has
// explicitly authorized injecting Table 4.2's own numbers for exactly these
// day types -- a new, separate decision from framework-structure.ts's
// "never guess" policy, not an extension of it.
//
// General phase anchors to 5K pace for every event; Supportive/Specific
// anchor to the athlete's own race pace (marathon pace for a marathon
// athlete, HMP for a half) -- phaseBasisFor is the one place that mapping
// lives, reused by both the seed-time enrichment and the live backfill so
// neither can drift from the other. Any phase this doesn't recognize
// (Base, Return to running, Return to training, or anything future)
// defaults to 5k, on the reasoning that every one of those is an
// early-build/recovery phase where an easy day is naturally
// aerobic-effort-anchored, not race-specific -- see the task's own
// Recovery addendum, which this default is what makes Jan 25's "Return to
// training" Recovery days resolve sensibly at all.
// Widened from the original "5k" | "marathon" (Half-Marathon backend
// work, Dec 2026), then again for 10K support (Dec 2026) -- every
// consumer of PaceBasis already flows straight into
// pace_percent_basis/target_pace_percent_basis, which is the DB's own
// public.pace_reference enum (5k/10k/half/marathon, plus the 4 zone keys
// never used here) -- so this type was already narrower than what the
// schema and the resolution pipeline (computeProgramPaceTarget,
// resolvePacePercent) support.
export type PaceBasis = "5k" | "marathon" | "half" | "10k";

// raceBasis is the Supportive/Specific anchor for THIS athlete's actual
// event -- "marathon" by default (every call site predating Half-Marathon
// support passes nothing and keeps its exact old behavior), "half" for a
// Canyon Half (or any future half-marathon framework) athlete. General
// phase (and every phase this function doesn't recognize) still always
// anchors to 5K regardless of event, per the target model: General bases
// off 5K pace for every distance.
export function phaseBasisFor(phaseKey: string, raceBasis: PaceBasis = "marathon"): PaceBasis {
  return phaseKey === "Supportive" || phaseKey === "Specific" ? raceBasis : "5k";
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

// The "half" row WAS a mechanically-derived band (HMP = 105% MP, applied
// to the marathon row) because Davis's own Table 4.2 doesn't cover the
// half marathon. Superseded (Brody, Dec 2026): Davis has since published
// a real, independent half-marathon day-type table -- John Davis,
// "Sub-70 half marathon training using a percentage-based approach,"
// Running Writings, July 2025 (runningwritings.com/2025/07/sub-70-half-
// marathon-training.html), under "Basic mileage paces: very easy, easy,
// and moderate run paces": "Very easy: 55% HMP or slower," "Easy:
// 60-70% HMP," "Moderate: 75-85% HMP," "Strong: 85-95% HMP." These are
// the half row's real source now, not a derivation from the marathon
// row -- they replace the earlier mechanically-derived 63/74/76/84/90/95
// outright. Marathon and 5K rows are untouched and still come from
// Davis Table 4.2 itself.
// The "10k" row is Davis's own published 10K day-type table (same source
// family as the half row above, John Davis / Running Writings): Very Easy
// 45-55%, Easy 55-65%, Moderate 70-80%, Strong 85-90% of 10K pace. Davis
// states Very Easy as a real two-sided range here (unlike every other
// basis, where Very Easy/Recovery is published ceiling-only, "at most
// N%, no floor") -- deliberately NOT carried through as a floor here:
// isCeilingPaceDayLabel and every display call site that reads it
// (workout-status.ts, calendar-data.ts, the workout detail page) decide
// "or slower" purely from the day LABEL, not the basis, so giving 10K's
// Very Easy a real floor would need those to become basis-aware too for
// one event's one day type. Using 55 (the range's own ceiling) keeps
// Very Easy a ceiling for every basis alike -- the smaller, lower-risk
// reading of "follow Davis's numbers as published," not a content error.
const BANDS: Record<PaceBasis, { veryEasyCeiling: number; easy: [number, number]; moderate: [number, number]; strong: [number, number] }> = {
  "5k": { veryEasyCeiling: 50, easy: [50, 60], moderate: [65, 75], strong: [80, 85] },
  marathon: { veryEasyCeiling: 70, easy: [70, 80], moderate: [82, 90], strong: [95, 100] },
  half: { veryEasyCeiling: 55, easy: [60, 70], moderate: [75, 85], strong: [85, 95] },
  "10k": { veryEasyCeiling: 55, easy: [55, 65], moderate: [70, 80], strong: [85, 90] },
};

// Experimental, Brody-authored coaching adjustment -- NOT part of Davis
// Table 4.2 itself. Rationale: LT1 occurs at a higher relative intensity
// in female runners (~2.7 points of relative speed, Nuuttila et al. 2025,
// 165 recreational runners), while LT2 shows no sex difference in relative
// speed. So the adjustment is +3 Davis percentage points, applied ONLY to
// sub-LT1 zones (Very Easy's ceiling, Easy/Easy+Strides/Easy LR's whole
// band, and Kenyan Progression's own floor) -- Moderate, Strong, and every
// LT2-anchored quality-session percentage are untouched for every athlete,
// per Brody's own explicit instruction. Recovery is deliberately excluded
// from this adjustment entirely (see tableEasyPacePercentForDayLabel's own
// Recovery case) -- it keeps the unadjusted ceiling for everyone.
const FEMALE_SUB_LT1_DELTA = 3;

/** One line for wherever the UI explains pace percentages to an athlete or coach -- this is Brody's own experimental call, not Davis doctrine, and must read that way everywhere it appears. */
export const FEMALE_ADJUSTMENT_EXPLANATION =
  "Experimental coaching adjustment, not part of Davis Table 4.2 itself: for female athletes, sub-threshold zones (Very Easy, Easy, Kenyan Progression) are raised +3 percentage points, reflecting LT1 occurring at a higher relative intensity in female runners (Nuuttila et al. 2025). Moderate, Strong, Recovery, and quality-session percentages are unchanged for everyone.";

/**
 * Kenyan Progression: one main step carrying the full Easy-min-to-Strong-max
 * span (per Brody's own decision -- no segmentation; the progression shape
 * lives in the prose/notes, the step just needs the full effort range so a
 * computed pace range displays) -- General 50-85% 5K, Supportive/Specific
 * 70-100% MP. Only the floor (Easy's own min) moves for a female athlete;
 * the ceiling is Strong's own max, an LT2-anchored number, untouched.
 */
function kenyanProgressionRange(basis: PaceBasis, isFemale: boolean): { min: number; max: number } {
  const band = BANDS[basis];
  return { min: band.easy[0] + (isFemale ? FEMALE_SUB_LT1_DELTA : 0), max: band.strong[1] };
}

/**
 * The one entry point the seed-time enrichment, the live backfill, and the
 * assignment-time female-adjustment pass (assign-program-actions.ts) all
 * call. `dayLabel` is the day's already-classified label (classifyWorkoutTitle's
 * output at seed time, or the real stored scheduled_workouts.day_label at
 * backfill/assignment time) -- this function never classifies anything
 * itself. Returns null for any day type outside this fix's scope (quality
 * sessions, off days, intervals, etc. all keep whatever they already have).
 *
 * `isFemale` defaults to false, so every existing call site (seed
 * enrichment, and any caller that hasn't been updated to pass an athlete's
 * sex) is byte-identical to standard Table 4.2 -- unknown/male never
 * silently drifts toward the adjusted numbers.
 */
export function tableEasyPacePercentForDayLabel(dayLabel: string, basis: PaceBasis, isFemale = false): EasyTablePercent | null {
  const band = BANDS[basis];
  switch (dayLabel) {
    case "Very Easy":
      return { basis, min: band.veryEasyCeiling + (isFemale ? FEMALE_SUB_LT1_DELTA : 0), max: null, isCeiling: true };
    // Recovery is NEVER adjusted, regardless of sex -- see this file's own
    // FEMALE_SUB_LT1_DELTA comment and the task that split this case out
    // of Very Easy's own (isFemale is intentionally not read here).
    case "Recovery":
      return { basis, min: band.veryEasyCeiling, max: null, isCeiling: true };
    case "Easy":
    case "Easy + Strides":
    case "Easy LR":
      return {
        basis,
        min: band.easy[0] + (isFemale ? FEMALE_SUB_LT1_DELTA : 0),
        max: band.easy[1] + (isFemale ? FEMALE_SUB_LT1_DELTA : 0),
        isCeiling: false,
      };
    case "Moderate":
      return { basis, min: band.moderate[0], max: band.moderate[1], isCeiling: false };
    case "Strong":
      return { basis, min: band.strong[0], max: band.strong[1], isCeiling: false };
    case "Kenyan Progression Run": {
      const r = kenyanProgressionRange(basis, isFemale);
      return { basis, min: r.min, max: r.max, isCeiling: false };
    }
    default:
      return null;
  }
}

/** Self-reported only (athlete_profiles.sex, set by the athlete via their own Settings page) -- never inferred. 'unspecified' and null both mean "no value," matching tableEasyPacePercentForDayLabel's own isFemale=false default. */
export function isFemaleSex(sex: string | null | undefined): boolean {
  return sex === "female";
}

/**
 * True only for the day types the female adjustment actually changes
 * (Very Easy's ceiling, the Easy band, Kenyan Progression's floor) --
 * Recovery, Moderate, and Strong are all in EASY_TABLE_DAY_LABELS but
 * never move for a female athlete, so the one-line UI disclosure (see
 * FEMALE_ADJUSTMENT_EXPLANATION) should never appear next to one of
 * those even for a female athlete, since nothing was actually adjusted.
 */
export function isFemaleAdjustedDayLabel(dayLabel: string | null | undefined): boolean {
  return dayLabel === "Very Easy" || dayLabel === "Easy" || dayLabel === "Easy + Strides" || dayLabel === "Easy LR" || dayLabel === "Kenyan Progression Run";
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
