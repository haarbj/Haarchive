import { describe, expect, it } from "vitest";
import { applyFemaleEasyPaceAdjustment } from "@/lib/private-coaching/easy-pace-female-adjustment";
import type { ResolvedProgramDay, ResolvedProgramStep, ResolvedProgramPhase } from "@/lib/private-coaching/program-generation";

function step(partial: Partial<ResolvedProgramStep> & { stepType: ResolvedProgramStep["stepType"] }): ResolvedProgramStep {
  return {
    sourceProgramDayId: "day-1",
    stepOrder: 1,
    durationS: null,
    durationMaxS: null,
    distanceM: null,
    distanceMaxM: null,
    targetType: "open",
    targetMin: null,
    targetMax: null,
    targetUnit: null,
    targetPaceReference: null,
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

function day(partial: Partial<ResolvedProgramDay> & { dayLabel: string; scheduledDate: string }): ResolvedProgramDay {
  return {
    sourceProgramDayId: "day-1",
    sessionSlot: null,
    isOptional: false,
    alternativeText: null,
    plannedDistanceM: null,
    plannedDistanceMaxM: null,
    plannedDurationS: null,
    plannedDurationMaxS: null,
    plannedPaceSPerMi: null,
    plannedPaceMaxSPerMi: null,
    paceReference: null,
    pacePercentBasis: null,
    pacePercentMin: null,
    pacePercentMax: null,
    plannedHrBpm: null,
    plannedHrMaxBpm: null,
    plannedRpe: null,
    plannedRpeMax: null,
    notes: null,
    steps: [],
    extras: [],
    ...partial,
  };
}

const GENERAL_PHASE: ResolvedProgramPhase = {
  phaseDefinitionId: "p1",
  phaseKey: "General",
  name: "General",
  startDate: "2027-06-01",
  endDate: "2027-06-30",
  explainer: null,
};
const SUPPORTIVE_PHASE: ResolvedProgramPhase = { ...GENERAL_PHASE, phaseKey: "Supportive", startDate: "2027-07-01", endDate: "2027-07-31" };

describe("applyFemaleEasyPaceAdjustment", () => {
  it("isFemale=false returns the exact same array -- never a re-ordered or re-constructed copy", () => {
    const days = [day({ dayLabel: "Very Easy", scheduledDate: "2027-06-07", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50 })] })];
    expect(applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE], false)).toBe(days);
  });

  it("Very Easy's ceiling step moves to 53% for a female athlete in General", () => {
    const days = [day({ dayLabel: "Very Easy", scheduledDate: "2027-06-07", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: null })] })];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE], true);
    expect(result[0].steps[0]).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 53, targetPacePercentMax: null });
  });

  it("resolves the correct basis per day from the phase date ranges (Supportive -> marathon)", () => {
    const days = [day({ dayLabel: "Easy", scheduledDate: "2027-07-10", steps: [step({ stepType: "main", targetPacePercentBasis: "marathon", targetPacePercentMin: 70, targetPacePercentMax: 80 })] })];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE, SUPPORTIVE_PHASE], true);
    expect(result[0].steps[0]).toMatchObject({ targetPacePercentMin: 73, targetPacePercentMax: 83 });
  });

  it("Recovery is never adjusted for anyone, even a female athlete", () => {
    const days = [day({ dayLabel: "Recovery", scheduledDate: "2027-06-07", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: null })] })];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE], true);
    expect(result[0].steps[0]).toMatchObject({ targetPacePercentMin: 50, targetPacePercentMax: null });
  });

  it("Moderate and Strong are untouched for a female athlete", () => {
    const days = [
      day({ dayLabel: "Moderate", scheduledDate: "2027-06-07", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 65, targetPacePercentMax: 75 })] }),
      day({ dayLabel: "Strong", scheduledDate: "2027-06-08", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 80, targetPacePercentMax: 85 })] }),
    ];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE], true);
    expect(result[0].steps[0]).toMatchObject({ targetPacePercentMin: 65, targetPacePercentMax: 75 });
    expect(result[1].steps[0]).toMatchObject({ targetPacePercentMin: 80, targetPacePercentMax: 85 });
  });

  it("quality-session day types (outside EASY_TABLE_DAY_LABELS) are completely untouched, even with a percent step", () => {
    const days = [day({ dayLabel: "Quality LR", scheduledDate: "2027-06-07", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 90, targetPacePercentMax: null })] })];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE], true);
    expect(result[0]).toEqual(days[0]);
  });

  it("a strides/interval sub-step with no percent is left alone -- only a step that already carries a percent gets re-derived", () => {
    const strides = step({ stepType: "interval", durationS: 20, repetitions: 8 });
    const days = [day({ dayLabel: "Easy + Strides", scheduledDate: "2027-06-07", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: 60 }), strides] })];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE], true);
    expect(result[0].steps[0]).toMatchObject({ targetPacePercentMin: 53, targetPacePercentMax: 63 });
    expect(result[0].steps[1]).toEqual(strides);
  });

  it("the day-level promoted pacePercent (when set) is re-derived to match the step", () => {
    const days = [
      day({
        dayLabel: "Very Easy",
        scheduledDate: "2027-06-07",
        pacePercentBasis: "5k",
        pacePercentMin: 50,
        pacePercentMax: null,
        steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: null })],
      }),
    ];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE], true);
    expect(result[0]).toMatchObject({ pacePercentBasis: "5k", pacePercentMin: 53, pacePercentMax: null });
  });

  it("a day with no covering phase defaults to 5k basis, same as phaseBasisFor's own default", () => {
    const days = [day({ dayLabel: "Very Easy", scheduledDate: "2027-08-01", steps: [step({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 50, targetPacePercentMax: null })] })];
    const result = applyFemaleEasyPaceAdjustment(days, [GENERAL_PHASE, SUPPORTIVE_PHASE], true);
    expect(result[0].steps[0]).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 53 });
  });
});
