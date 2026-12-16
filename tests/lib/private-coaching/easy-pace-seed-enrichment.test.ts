import { describe, expect, it } from "vitest";
import { enrichSeedDayWithEasyPacePercentage } from "@/lib/private-coaching/easy-pace-seed-enrichment";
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

  it("a conditional-variant day (e.g. mesa W17D7) is left completely alone", () => {
    const original = day({
      phaseKey: "Specific",
      notes: "",
      steps: null,
      conditionalVariants: [{ condition: "saturday-marathon", distanceMiMin: null, distanceMiMax: null, steps: null }],
    });
    expect(enrichSeedDayWithEasyPacePercentage(original)).toEqual(original);
  });
});
