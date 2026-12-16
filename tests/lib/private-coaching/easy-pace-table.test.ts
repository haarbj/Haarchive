import { describe, expect, it } from "vitest";
import { phaseBasisFor, tableEasyPacePercentForDayLabel, isCeilingPaceDayLabel, isFemaleSex, EASY_TABLE_DAY_LABELS } from "@/lib/private-coaching/easy-pace-table";

describe("phaseBasisFor", () => {
  it("anchors Supportive and Specific to marathon pace", () => {
    expect(phaseBasisFor("Supportive")).toBe("marathon");
    expect(phaseBasisFor("Specific")).toBe("marathon");
  });

  it("defaults every other phase (General, Base, Return to running/training, and anything future) to 5k", () => {
    expect(phaseBasisFor("General")).toBe("5k");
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
