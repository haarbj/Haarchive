// The seed-time half of the Davis Table 4.2 fix (easy-pace-table.ts holds
// the actual percentages/ceiling rule). Runs AFTER framework-structure.ts's
// own parser (and, for the recovery program, after buildRecoveryProgramSeed)
// has already attached whatever real, source-stated steps exist -- this
// module only ever adds a percent to a day that currently has none, using
// the exact same classification (classifyWorkoutTitle) program-generation.ts
// uses at assignment time, so a day enriched here reads identically to how
// it would be labeled/displayed once assigned. Never touches notes,
// distanceMiMin/Max, title, or an existing percent-bearing step.
//
// CRITICAL: this module's own classification of `day` is computed BEFORE
// the percent is added to its steps, and is persisted onto the returned
// day's `dayLabel` field for exactly that reason. Once the percent is on
// the main step, re-running classifyWorkoutTitle against the NEW steps at
// runtime no longer reaches the same answer -- a single continuous,
// percent-bearing, no-reps main step always classifies as "Steady State"
// regardless of what the percent actually is, so an enriched Easy, Easy +
// Strides, or Moderate day would silently read as "Steady State" (and
// explain itself as a Strong run) if program-generation.ts had to
// reclassify it from scratch. Persisting `dayLabel` here means it never
// has to -- program-generation.ts already prefers a non-null day.dayLabel
// over reclassifying (`day.dayLabel ?? classifyWorkoutTitle(...)`).
import type { SeedDay } from "./framework-seed";
import { hasExplicitPaceToken, type SeedDayStep } from "./framework-structure";
import { classifyWorkoutTitle, type TitleStep } from "./workout-title";
import { phaseBasisFor, tableEasyPacePercentForDayLabel, type PaceBasis } from "./easy-pace-table";

function toTitleSteps(steps: SeedDayStep[] | null | undefined): TitleStep[] | null {
  if (!steps || steps.length === 0) return null;
  return steps.map((s) => ({
    stepType: s.stepType,
    targetPacePercentBasis: s.targetPacePercentBasis,
    targetPacePercentMin: s.targetPacePercentMin,
    targetPacePercentMax: s.targetPacePercentMax,
    repetitions: s.repetitions,
    restS: s.restS,
    restMaxS: s.restMaxS,
  }));
}

function hasAnyWorkPercent(steps: SeedDayStep[] | null | undefined): boolean {
  if (!steps) return false;
  return steps.some((s) => s.stepType !== "warmup" && s.stepType !== "cooldown" && s.targetPacePercentBasis != null && s.targetPacePercentMin != null);
}

function nextStepOrder(steps: SeedDayStep[] | null | undefined): number {
  if (!steps || steps.length === 0) return 1;
  return Math.max(...steps.map((s) => s.stepOrder)) + 1;
}

export function enrichSeedDayWithEasyPacePercentage(day: SeedDay, raceBasis: PaceBasis = "marathon"): SeedDay {
  // A conditional-variant day has no single real steps/notes to classify
  // against (see framework-structure.ts's own ConditionalVariant comment)
  // -- out of scope here, same as it is for the automatic parser.
  const existingStepsBeforeEnrichment = day.steps ?? [];
  const mainStepBeforeEnrichment = existingStepsBeforeEnrichment.find((s) => s.stepType === "main");

  // Whether THIS day's own enrichable gap (the "main" step specifically,
  // when one exists -- otherwise any work step) already has a percent.
  // Narrowed from "does ANY work step have a percent" to "does the step
  // this function would actually fill have one" so a pickups day (a bare
  // "main" step for the easy base, plus a SEPARATE "interval" step the
  // parser already gave a real percent for its own pickup block) still
  // gets its own main step's base-easy percent filled in -- the pickup
  // step having a percent doesn't mean there's nothing left to enrich.
  const enrichableStepAlreadyHasPercent = mainStepBeforeEnrichment
    ? mainStepBeforeEnrichment.targetPacePercentBasis != null
    : hasAnyWorkPercent(day.steps);
  if (enrichableStepAlreadyHasPercent) return day;

  // A day with no structured work-percent step ANYWHERE but whose own
  // prose states a real "<P>% <basis>" clause (e.g. an alternating-km
  // session the parser failed to structure) is a parser gap, not an easy/
  // moderate/strong day -- see hasExplicitPaceToken's own comment
  // (framework-structure.ts). Gated on hasAnyWorkPercent specifically
  // (not the narrower check above): once the parser HAS successfully
  // captured the prose's explicit percent on some other step (a pickups
  // day's own interval leg), that token is no longer "unresolved" -- the
  // remaining bare main step is the separate, legitimate Table 4.2 gap
  // the source prose genuinely never numbers, not evidence of a parser
  // failure.
  if (!hasAnyWorkPercent(day.steps) && day.notes && hasExplicitPaceToken(day.notes)) return day;

  const label = classifyWorkoutTitle({
    notes: day.notes,
    distanceMiMin: day.distanceMiMin ?? null,
    steps: toTitleSteps(day.steps),
  });
  // "Fartlek" isn't its own Table 4.2 row -- its base effort is whichever
  // of Easy/Moderate the day's own prose actually states (parsePickupsDay
  // carries that straight through onto the main step's own `instructions`,
  // e.g. "easy to moderate"/"easy progressing to moderate"), per the SAME
  // "progressing to X resolves at X" rule effortTierFromNotes already
  // applies everywhere else in this file's own classifier. The persisted
  // dayLabel stays the real "Fartlek" either way -- only the table lookup
  // uses this resolved stand-in.
  const tableLookupLabel =
    label === "Fartlek" ? (/to\s+moderate|progressing to moderate/i.test(mainStepBeforeEnrichment?.instructions ?? "") ? "Moderate" : "Easy") : label;
  const table = tableEasyPacePercentForDayLabel(tableLookupLabel, phaseBasisFor(day.phaseKey, raceBasis));
  if (!table) return day;

  const existingSteps = day.steps ?? [];
  // A day that already has a real "main" step (e.g. Easy + Strides' own
  // easy-progressing-to-moderate segment, or a Kenyan Progression day's
  // "Kenyan-style progression" main step) gets the percent added onto that
  // SAME step -- its distance/instructions stay exactly as authored, per
  // the task's own "do not change distances" instruction. A day with no
  // steps at all gets exactly one new bare main step carrying only the
  // percent (no distance/duration -- the day-level distance is untouched).
  const mainIndex = existingSteps.findIndex((s) => s.stepType === "main");
  const newSteps: SeedDayStep[] =
    mainIndex >= 0
      ? existingSteps.map((s, i) =>
          i === mainIndex
            ? { ...s, targetPacePercentBasis: table.basis, targetPacePercentMin: table.min, targetPacePercentMax: table.max }
            : s,
        )
      : [
          ...existingSteps,
          {
            stepOrder: nextStepOrder(existingSteps),
            stepType: "main",
            durationS: null,
            durationMaxS: null,
            distanceM: null,
            distanceMaxM: null,
            targetPacePercentBasis: table.basis,
            targetPacePercentMin: table.min,
            targetPacePercentMax: table.max,
            repetitions: null,
            repetitionsMax: null,
            restS: null,
            restMaxS: null,
            instructions: null,
          },
        ];

  return { ...day, dayLabel: label, steps: newSteps };
}

export function enrichSeedDaysWithEasyPacePercentages(days: SeedDay[], raceBasis: PaceBasis = "marathon"): SeedDay[] {
  return days.map((day) => enrichSeedDayWithEasyPacePercentage(day, raceBasis));
}
