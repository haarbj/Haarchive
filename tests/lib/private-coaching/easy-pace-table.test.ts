import { describe, expect, it } from "vitest";
import { phaseBasisFor, tableEasyPacePercentForDayLabel, isCeilingPaceDayLabel, EASY_TABLE_DAY_LABELS } from "@/lib/private-coaching/easy-pace-table";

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
