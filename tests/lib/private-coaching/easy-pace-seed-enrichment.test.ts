import { describe, expect, it } from "vitest";
import { enrichSeedDayWithEasyPacePercentage } from "@/lib/private-coaching/easy-pace-seed-enrichment";
import { classifyWorkoutTitle } from "@/lib/private-coaching/workout-title";
import type { SeedDay } from "@/lib/private-coaching/framework-seed";
import type { SeedDayStep } from "@/lib/private-coaching/framework-structure";

function day(partial: Partial<SeedDay> & { phaseKey: string; notes: string }): SeedDay {
  return {
    weekNumber: 1,
    dayOfWeek: 1,
    sessionSlot: null,
    isOptional: false,
    alternativeText: null,
    difficultyLabel: null,
    plannedRpe: null,
    plannedRpeMax: null,
    isEventDay: false,
    distanceMiMin: null,
    distanceMiMax: null,
    steps: null,
    ...partial,
  };
}

function step(partial: Partial<SeedDayStep> & { stepType: SeedDayStep["stepType"] }): SeedDayStep {
  return {
    stepOrder: 1,
    durationS: null,
    durationMaxS: null,
    distanceM: null,
    distanceMaxM: null,
    targetPacePercentBasis: null,
    targetPacePercentMin: null,
    targetPacePercentMax: null,
    repetitions: null,
    repetitionsMax: null,
    restS: null,
    restMaxS: null,
    instructions: null,
    ...partial,
  };
}

describe("enrichSeedDayWithEasyPacePercentage", () => {
  it("a Very Easy day with no steps gets exactly one new main step carrying the 5K ceiling (General phase)", () => {
    const result = enrichSeedDayWithEasyPacePercentage(day({ phaseKey: "General", notes: "6 mi very easy", distanceMiMin: 6 }));
    expect(result.steps).toHaveLength(1);
    expect(result.steps![0]).toMatchObject({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: null });
    expect(result.dayLabel).toBe("Very Easy");
    // distance/notes are never touched by this module
    expect(result.distanceMiMin).toBe(6);
    expect(result.notes).toBe("6 mi very easy");
  });

  it("the same Very Easy day in a Supportive phase gets the marathon-pace ceiling instead", () => {
    const result = enrichSeedDayWithEasyPacePercentage(day({ phaseKey: "Supportive", notes: "6 mi very easy", distanceMiMin: 6 }));
    expect(result.steps![0]).toMatchObject({ targetPacePercentBasis: "marathon", targetPacePercentMin: 70, targetPacePercentMax: null });
  });

  it("Kenyan Progression gets one main step with the full Easy-to-Strong range, not segmented", () => {
    const result = enrichSeedDayWithEasyPacePercentage(day({ phaseKey: "General", notes: "6 mi Kenyan-style progression + 1 mi easy", distanceMiMin: 7 }));
    expect(result.steps).toHaveLength(1);
    expect(result.steps![0]).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: 85 });
    expect(result.dayLabel).toBe("Kenyan Progression Run");
  });

  it("Easy + Strides keeps its existing strides step untouched and adds the percent to the existing main step, not a new one", () => {
    const original = day({
      phaseKey: "General",
      notes: "3 mi easy progressing to moderate, then 8 x 20 sec strides",
      distanceMiMin: 3,
      steps: [
        step({ stepOrder: 1, stepType: "main", distanceM: 4828, instructions: "Easy progressing to moderate" }),
        step({ stepOrder: 2, stepType: "interval", durationS: 20, repetitions: 8, instructions: "20 sec strides" }),
      ],
    });
    const result = enrichSeedDayWithEasyPacePercentage(original);
    expect(result.steps).toHaveLength(2);
    expect(result.steps![0]).toMatchObject({ stepType: "main", distanceM: 4828, instructions: "Easy progressing to moderate", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: 60 });
    // the strides step itself is completely untouched
    expect(result.steps![1]).toEqual(original.steps![1]);
    expect(result.dayLabel).toBe("Easy + Strides");
  });

  // Regression coverage for two real production bugs: a day enriched with
  // a bare percent on its one continuous main step reclassified as
  // "Steady State" (-> wrongly explained as "Strong run") when
  // program-generation.ts's runtime classifyWorkoutTitle call ran against
  // the ENRICHED steps instead of the seed-time dayLabel this module now
  // persists. Both assert the exact day shapes that actually broke.
  describe("regression: persisted dayLabel prevents runtime reclassification drift", () => {
    it("a day 2-style 'easy with strides' day (Canyon week 1 day 2) classifies as Easy + Strides, not Steady State", () => {
      const original = day({ phaseKey: "General", notes: "4–5 mi easy with 4 × 20 sec strides", distanceMiMin: 4 });
      const result = enrichSeedDayWithEasyPacePercentage(original);
      expect(result.dayLabel).toBe("Easy + Strides");
      expect(result.steps![0]).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: 60 });
      // Proves the drift this fix closes: reclassifying from the now-
      // enriched steps alone (what runtime used to do before dayLabel was
      // persisted) gives a DIFFERENT, wrong answer.
      const reclassifiedFromEnrichedSteps = classifyWorkoutTitle({
        notes: result.notes,
        distanceMiMin: result.distanceMiMin ?? null,
        steps: result.steps!.map((s) => ({
          stepType: s.stepType,
          targetPacePercentBasis: s.targetPacePercentBasis,
          targetPacePercentMin: s.targetPacePercentMin,
          targetPacePercentMax: s.targetPacePercentMax,
          repetitions: s.repetitions,
          restS: s.restS,
          restMaxS: s.restMaxS,
        })),
      });
      expect(reclassifiedFromEnrichedSteps).toBe("Steady State");
      expect(reclassifiedFromEnrichedSteps).not.toBe(result.dayLabel);
    });

    it("a day 5-style 'easy progressing to moderate' day (Canyon week 1 day 5) classifies as Moderate, not Steady State", () => {
      const original = day({ phaseKey: "General", notes: "3–5 mi easy progressing to moderate", distanceMiMin: 3 });
      const result = enrichSeedDayWithEasyPacePercentage(original);
      expect(result.dayLabel).toBe("Moderate");
      expect(result.steps![0]).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 65, targetPacePercentMax: 75 });
      const reclassifiedFromEnrichedSteps = classifyWorkoutTitle({
        notes: result.notes,
        distanceMiMin: result.distanceMiMin ?? null,
        steps: result.steps!.map((s) => ({
          stepType: s.stepType,
          targetPacePercentBasis: s.targetPacePercentBasis,
          targetPacePercentMin: s.targetPacePercentMin,
          targetPacePercentMax: s.targetPacePercentMax,
          repetitions: s.repetitions,
          restS: s.restS,
          restMaxS: s.restMaxS,
        })),
      });
      expect(reclassifiedFromEnrichedSteps).toBe("Steady State");
      expect(reclassifiedFromEnrichedSteps).not.toBe(result.dayLabel);
    });
  });

  it("a day that already has a real percent-bearing step is left completely alone", () => {
    const original = day({
      phaseKey: "General",
      notes: "4-5 mi strong at 98-100% of marathon pace",
      steps: [step({ stepType: "main", targetPacePercentBasis: "marathon", targetPacePercentMin: 98, targetPacePercentMax: 100 })],
    });
    expect(enrichSeedDayWithEasyPacePercentage(original)).toEqual(original);
  });

  it("a day type outside this fix's scope (e.g. a quality long run already classified by its own prose) is left alone", () => {
    const original = day({ phaseKey: "General", notes: "12 mi long fast run at 90-95% of marathon pace", distanceMiMin: 12 });
    // No percent anywhere in prose/steps and classifyWorkoutTitle reads
    // this as a quality long run via its own stated percent -- but since
    // that percent is literally stated in the prose, framework-structure.ts's
    // parser (not this module) is responsible for it; this module only
    // acts when NOTHING resolved a percent, and a Quality LR's own label
    // is outside EASY_TABLE_DAY_LABELS regardless.
    const result = enrichSeedDayWithEasyPacePercentage(original);
    expect(result).toEqual(original);
  });

  // Task E regression: a day the structural parser couldn't resolve into
  // steps (steps: null) but whose own prose states a real "<P>% <basis>"
  // clause must never be silently "rescued" with a Table 4.2 band -- that
  // was exactly the alternating-km bug (103 of 127 days across the half
  // library collapsed into a bogus single "Very Easy"/"Easy" step this way).
  it("a day with no steps but an explicit HMP percent clause in its notes is left completely alone (no silent Table 4.2 fallback)", () => {
    const original = day({
      phaseKey: "Supportive",
      notes: "1.5 mi progressive warm-up + 4 strides\n6 x (1 km at 95% HMP, 1 km at 80-85% HMP)\n1 mi very easy cool-down",
      steps: null,
    });
    expect(enrichSeedDayWithEasyPacePercentage(original, "half")).toEqual(original);
  });

  it("a day with no steps but an explicit MP percent clause in its notes is left completely alone", () => {
    const original = day({ phaseKey: "Supportive", notes: "5 x (2 km at 108% MP, 1 km at 80-85% MP)", steps: null });
    expect(enrichSeedDayWithEasyPacePercentage(original)).toEqual(original);
  });

  it("a conditional-variant day (e.g. mesa W17D7) is left completely alone", () => {
    const original = day({
      phaseKey: "Specific",
      notes: "",
      steps: null,
      conditionalVariants: [{ condition: "saturday-marathon", distanceMiMin: null, distanceMiMax: null, steps: null }],
    });
    expect(enrichSeedDayWithEasyPacePercentage(original)).toEqual(original);
  });

  // Task F (labeling follow-up): the embedded-pickups fartlek shape already
  // has its own pickup-block percent from the parser (parsePickupsDay) --
  // this module's job is only the SEPARATE base-easy "main" step, which the
  // parser deliberately leaves bare. Confirms the generalized "fill the
  // main step specifically" gate (not "skip if ANY step has a percent")
  // actually fires here, and that it never touches the pickup step itself.
  describe("embedded-pickups fartlek day: base-easy main step gets the Davis band, pickup step is untouched", () => {
    it("General phase -- 5K-basis Easy band", () => {
      const original = day({
        phaseKey: "General",
        notes: "6-8 mi easy with 15 min of (1 min at ~95% 5k effort, 3 min easy) in the middle",
        distanceMiMin: 6,
        distanceMiMax: 8,
        steps: [
          step({ stepOrder: 1, stepType: "main", instructions: "easy" }),
          step({ stepOrder: 2, stepType: "interval", durationS: 900, targetPacePercentBasis: "5k", targetPacePercentMin: 95, instructions: "pickup block" }),
        ],
      });
      const result = enrichSeedDayWithEasyPacePercentage(original);
      expect(result.dayLabel).toBe("Fartlek");
      expect(result.steps).toHaveLength(2);
      expect(result.steps![0]).toMatchObject({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: 60 });
      // the pickup step is completely untouched
      expect(result.steps![1]).toEqual(original.steps![1]);
    });

    it("Supportive phase, half-marathon athlete -- base gets the half-basis Easy band", () => {
      const original = day({
        phaseKey: "Supportive",
        notes: "6-8 mi easy with 15 min of (1 min at ~95% 5k effort, 3 min easy) in the middle",
        steps: [
          step({ stepOrder: 1, stepType: "main", instructions: "easy" }),
          step({ stepOrder: 2, stepType: "interval", durationS: 900, targetPacePercentBasis: "5k", targetPacePercentMin: 95 }),
        ],
      });
      const result = enrichSeedDayWithEasyPacePercentage(original, "half");
      expect(result.steps![0]).toMatchObject({ targetPacePercentBasis: "half", targetPacePercentMin: 60, targetPacePercentMax: 70 });
    });

    it("'easy to moderate'/'progressing to moderate' base effort resolves to the Moderate band, not Easy -- same 'progressing to X resolves at X' rule used elsewhere in this classifier", () => {
      const original = day({
        phaseKey: "General",
        notes: "7 mi easy progressing to moderate with 17 min of (1 min at ~95% 5k effort, 3 min moderate) in the middle",
        steps: [
          step({ stepOrder: 1, stepType: "main", instructions: "easy progressing to moderate" }),
          step({ stepOrder: 2, stepType: "interval", durationS: 1020, targetPacePercentBasis: "5k", targetPacePercentMin: 95 }),
        ],
      });
      const result = enrichSeedDayWithEasyPacePercentage(original);
      expect(result.steps![0]).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 65, targetPacePercentMax: 75 });
    });
  });
});
