import { describe, expect, it } from "vitest";
import { phaseBasisFor, tableEasyPacePercentForDayLabel, isCeilingPaceDayLabel, isFemaleSex, EASY_TABLE_DAY_LABELS } from "@/lib/private-coaching/easy-pace-table";

describe("phaseBasisFor", () => {
  it("anchors Supportive and Specific to marathon pace when no raceBasis is passed -- every pre-Half-Marathon call site keeps its exact old behavior", () => {
    expect(phaseBasisFor("Supportive")).toBe("marathon");
    expect(phaseBasisFor("Specific")).toBe("marathon");
  });

  it("anchors Supportive and Specific to whatever raceBasis is passed -- half for a half-marathon athlete", () => {
    expect(phaseBasisFor("Supportive", "half")).toBe("half");
    expect(phaseBasisFor("Specific", "half")).toBe("half");
  });

  it("defaults every other phase (General, Base, Return to running/training, and anything future) to 5k regardless of raceBasis -- General anchors to 5K for every event", () => {
    expect(phaseBasisFor("General")).toBe("5k");
    expect(phaseBasisFor("General", "half")).toBe("5k");
    expect(phaseBasisFor("Base")).toBe("5k");
    expect(phaseBasisFor("Return to running")).toBe("5k");
    expect(phaseBasisFor("Return to training")).toBe("5k");
    expect(phaseBasisFor("Some Future Phase")).toBe("5k");
  });
});

describe("tableEasyPacePercentForDayLabel", () => {
  it("Very Easy is a ceiling, with no floor -- at most 50% 5K / 70% MP", () => {
    expect(tableEasyPacePercentForDayLabel("Very Easy", "5k")).toEqual({ basis: "5k", min: 50, max: null, isCeiling: true });
    expect(tableEasyPacePercentForDayLabel("Very Easy", "marathon")).toEqual({ basis: "marathon", min: 70, max: null, isCeiling: true });
  });

  it("Recovery gets the exact same ceiling as Very Easy", () => {
    expect(tableEasyPacePercentForDayLabel("Recovery", "5k")).toEqual(tableEasyPacePercentForDayLabel("Very Easy", "5k"));
    expect(tableEasyPacePercentForDayLabel("Recovery", "marathon")).toEqual(tableEasyPacePercentForDayLabel("Very Easy", "marathon"));
  });

  it("Easy, Easy + Strides, and Easy LR all share the Easy band, never a ceiling", () => {
    const expected5k = { basis: "5k", min: 50, max: 60, isCeiling: false };
    expect(tableEasyPacePercentForDayLabel("Easy", "5k")).toEqual(expected5k);
    expect(tableEasyPacePercentForDayLabel("Easy + Strides", "5k")).toEqual(expected5k);
    expect(tableEasyPacePercentForDayLabel("Easy LR", "5k")).toEqual(expected5k);
    expect(tableEasyPacePercentForDayLabel("Easy", "marathon")).toEqual({ basis: "marathon", min: 70, max: 80, isCeiling: false });
  });

  it("Moderate and Strong bands", () => {
    expect(tableEasyPacePercentForDayLabel("Moderate", "5k")).toEqual({ basis: "5k", min: 65, max: 75, isCeiling: false });
    expect(tableEasyPacePercentForDayLabel("Strong", "5k")).toEqual({ basis: "5k", min: 80, max: 85, isCeiling: false });
    expect(tableEasyPacePercentForDayLabel("Moderate", "marathon")).toEqual({ basis: "marathon", min: 82, max: 90, isCeiling: false });
    expect(tableEasyPacePercentForDayLabel("Strong", "marathon")).toEqual({ basis: "marathon", min: 95, max: 100, isCeiling: false });
  });

  it("Kenyan Progression Run is one wide range, Easy-min to Strong-max, never a ceiling and never segmented", () => {
    expect(tableEasyPacePercentForDayLabel("Kenyan Progression Run", "5k")).toEqual({ basis: "5k", min: 50, max: 85, isCeiling: false });
    expect(tableEasyPacePercentForDayLabel("Kenyan Progression Run", "marathon")).toEqual({ basis: "marathon", min: 70, max: 100, isCeiling: false });
  });

  it("every day type outside this fix's scope returns null -- quality sessions, off days, intervals all keep what they have", () => {
    for (const label of ["Quality LR", "Moderate LR", "Intervals", "Steady State", "Off", "Off or Easy", "Race", "Cruise Intervals", "MP Progression", "Hill Repeats"]) {
      expect(tableEasyPacePercentForDayLabel(label, "5k")).toBeNull();
    }
  });

  it("EASY_TABLE_DAY_LABELS lists exactly the covered labels, nothing else", () => {
    for (const label of EASY_TABLE_DAY_LABELS) {
      expect(tableEasyPacePercentForDayLabel(label, "5k")).not.toBeNull();
    }
  });
});

describe("tableEasyPacePercentForDayLabel -- female adjustment (isFemale=true)", () => {
  it("Very Easy's ceiling moves +3, in both bases", () => {
    expect(tableEasyPacePercentForDayLabel("Very Easy", "5k", true)).toEqual({ basis: "5k", min: 53, max: null, isCeiling: true });
    expect(tableEasyPacePercentForDayLabel("Very Easy", "marathon", true)).toEqual({ basis: "marathon", min: 73, max: null, isCeiling: true });
  });

  it("Recovery NEVER adjusts, even when isFemale is explicitly true -- always the standard ceiling", () => {
    expect(tableEasyPacePercentForDayLabel("Recovery", "5k", true)).toEqual({ basis: "5k", min: 50, max: null, isCeiling: true });
    expect(tableEasyPacePercentForDayLabel("Recovery", "marathon", true)).toEqual({ basis: "marathon", min: 70, max: null, isCeiling: true });
  });

  it("Easy/Easy + Strides/Easy LR shift the whole band +3", () => {
    const expected5k = { basis: "5k", min: 53, max: 63, isCeiling: false };
    expect(tableEasyPacePercentForDayLabel("Easy", "5k", true)).toEqual(expected5k);
    expect(tableEasyPacePercentForDayLabel("Easy + Strides", "5k", true)).toEqual(expected5k);
    expect(tableEasyPacePercentForDayLabel("Easy LR", "5k", true)).toEqual(expected5k);
    expect(tableEasyPacePercentForDayLabel("Easy", "marathon", true)).toEqual({ basis: "marathon", min: 73, max: 83, isCeiling: false });
  });

  it("Kenyan Progression: only the floor moves (+3), the ceiling (Strong's own max) is untouched", () => {
    expect(tableEasyPacePercentForDayLabel("Kenyan Progression Run", "5k", true)).toEqual({ basis: "5k", min: 53, max: 85, isCeiling: false });
    expect(tableEasyPacePercentForDayLabel("Kenyan Progression Run", "marathon", true)).toEqual({ basis: "marathon", min: 73, max: 100, isCeiling: false });
  });

  it("Moderate and Strong are completely unchanged for female athletes", () => {
    expect(tableEasyPacePercentForDayLabel("Moderate", "5k", true)).toEqual(tableEasyPacePercentForDayLabel("Moderate", "5k", false));
    expect(tableEasyPacePercentForDayLabel("Strong", "5k", true)).toEqual(tableEasyPacePercentForDayLabel("Strong", "5k", false));
    expect(tableEasyPacePercentForDayLabel("Moderate", "marathon", true)).toEqual(tableEasyPacePercentForDayLabel("Moderate", "marathon", false));
    expect(tableEasyPacePercentForDayLabel("Strong", "marathon", true)).toEqual(tableEasyPacePercentForDayLabel("Strong", "marathon", false));
  });

  it("isFemale defaults to false -- every pre-existing call site (seed enrichment) stays byte-identical to standard Table 4.2", () => {
    for (const label of EASY_TABLE_DAY_LABELS) {
      expect(tableEasyPacePercentForDayLabel(label, "5k")).toEqual(tableEasyPacePercentForDayLabel(label, "5k", false));
    }
  });
});

describe("tableEasyPacePercentForDayLabel -- half-marathon basis", () => {
  // Davis's own published half-marathon day-type table (Running Writings,
  // "Sub-70 half marathon training using a percentage-based approach,"
  // July 2025), superseding the earlier mechanically-derived 63/74/76/84/90/95
  // (Brody's ruling, Dec 2026). These percentages are fixed regardless of
  // the athlete's weekly mileage/level -- only workout volume and intensity
  // scale down for a sub-sub-70 athlete, not the percentages themselves.
  it("Very Easy / Recovery ceiling is 55% HMP, Davis's own published value", () => {
    expect(tableEasyPacePercentForDayLabel("Very Easy", "half")).toEqual({ basis: "half", min: 55, max: null, isCeiling: true });
    expect(tableEasyPacePercentForDayLabel("Recovery", "half")).toEqual({ basis: "half", min: 55, max: null, isCeiling: true });
  });

  it("Easy band is 60-70% HMP, Davis's own published value", () => {
    expect(tableEasyPacePercentForDayLabel("Easy", "half")).toEqual({ basis: "half", min: 60, max: 70, isCeiling: false });
  });

  it("Moderate and Strong are Davis's own published values, unaffected by sex", () => {
    expect(tableEasyPacePercentForDayLabel("Moderate", "half")).toEqual({ basis: "half", min: 75, max: 85, isCeiling: false });
    expect(tableEasyPacePercentForDayLabel("Strong", "half")).toEqual({ basis: "half", min: 85, max: 95, isCeiling: false });
  });

  it("Kenyan Progression spans the Easy floor to the Strong ceiling, same as 5k/marathon", () => {
    expect(tableEasyPacePercentForDayLabel("Kenyan Progression Run", "half")).toEqual({ basis: "half", min: 60, max: 95, isCeiling: false });
  });

  it("the female sub-LT1 adjustment still applies to half-basis sub-LT1 zones the same way it does for 5k/marathon", () => {
    expect(tableEasyPacePercentForDayLabel("Easy", "half", true)?.min).toBe(63);
    expect(tableEasyPacePercentForDayLabel("Moderate", "half", true)?.min).toBe(75); // unaffected -- not a sub-LT1 zone
  });
});

describe("tableEasyPacePercentForDayLabel -- 10K basis", () => {
  // Davis's own published 10K day-type table (Running Writings, Oct 2024
  // percentage-based 10K training): "Very Easy 45-55%, Easy 55-65%,
  // Moderate 70-80%, Strong 85-90%" of 10K pace. Unlike every other basis,
  // Davis states Very Easy here as a real two-sided range, not ceiling-
  // only -- deliberately kept ceiling-only here too (55, the range's own
  // top), not a new floor, so isCeilingPaceDayLabel's existing label-only
  // (not basis-aware) "or slower" display logic stays correct for every
  // basis without having to thread a basis parameter through it and every
  // call site. See easy-pace-table.ts's own BANDS comment for the full
  // reasoning.
  it("Very Easy / Recovery ceiling is 55% of 10K pace (the top of Davis's published 45-55% range)", () => {
    expect(tableEasyPacePercentForDayLabel("Very Easy", "10k")).toEqual({ basis: "10k", min: 55, max: null, isCeiling: true });
    expect(tableEasyPacePercentForDayLabel("Recovery", "10k")).toEqual({ basis: "10k", min: 55, max: null, isCeiling: true });
  });

  it("Easy band is 55-65% of 10K pace, Davis's own published value", () => {
    expect(tableEasyPacePercentForDayLabel("Easy", "10k")).toEqual({ basis: "10k", min: 55, max: 65, isCeiling: false });
  });

  it("Moderate and Strong are Davis's own published values", () => {
    expect(tableEasyPacePercentForDayLabel("Moderate", "10k")).toEqual({ basis: "10k", min: 70, max: 80, isCeiling: false });
    expect(tableEasyPacePercentForDayLabel("Strong", "10k")).toEqual({ basis: "10k", min: 85, max: 90, isCeiling: false });
  });

  it("Kenyan Progression spans the Easy floor to the Strong ceiling, same as every other basis", () => {
    expect(tableEasyPacePercentForDayLabel("Kenyan Progression Run", "10k")).toEqual({ basis: "10k", min: 55, max: 90, isCeiling: false });
  });

  it("the female sub-LT1 adjustment still applies to 10K-basis sub-LT1 zones the same way it does for every other basis", () => {
    expect(tableEasyPacePercentForDayLabel("Easy", "10k", true)?.min).toBe(58);
    expect(tableEasyPacePercentForDayLabel("Moderate", "10k", true)?.min).toBe(70); // unaffected -- not a sub-LT1 zone
  });
});

describe("isFemaleSex", () => {
  it("true only for the literal string 'female'", () => {
    expect(isFemaleSex("female")).toBe(true);
  });

  it("false for male, unspecified, null, and undefined -- never inferred, never defaulted to adjusted", () => {
    expect(isFemaleSex("male")).toBe(false);
    expect(isFemaleSex("unspecified")).toBe(false);
    expect(isFemaleSex(null)).toBe(false);
    expect(isFemaleSex(undefined)).toBe(false);
  });
});

describe("isCeilingPaceDayLabel", () => {
  it("true only for Very Easy and Recovery", () => {
    expect(isCeilingPaceDayLabel("Very Easy")).toBe(true);
    expect(isCeilingPaceDayLabel("Recovery")).toBe(true);
  });

  it("false for every other label, including Kenyan Progression's own wide range and null/undefined", () => {
    expect(isCeilingPaceDayLabel("Easy")).toBe(false);
    expect(isCeilingPaceDayLabel("Kenyan Progression Run")).toBe(false);
    expect(isCeilingPaceDayLabel("Quality LR")).toBe(false);
    expect(isCeilingPaceDayLabel(null)).toBe(false);
    expect(isCeilingPaceDayLabel(undefined)).toBe(false);
  });
});
