import { describe, expect, it } from "vitest";

import { GOAL_PURPOSE_SETTING, MENTAL_ROUTINES, VISUALIZATION_PRACTICE, getMentalRoutine } from "@/lib/mental-training/routines";

describe("MENTAL_ROUTINES", () => {
  it("carries exactly Goal & Purpose Setting and Visualization Practice, in that order (the build prompt's starting pair)", () => {
    expect(MENTAL_ROUTINES).toEqual([GOAL_PURPOSE_SETTING, VISUALIZATION_PRACTICE]);
  });

  it("has no em dashes anywhere in user-visible copy", () => {
    for (const routine of MENTAL_ROUTINES) {
      expect(routine.frequency).not.toContain("—");
      expect(routine.guidance).not.toContain("—");
      if (routine.minimumVersion) expect(routine.minimumVersion).not.toContain("—");
      for (const phase of routine.phases) {
        for (const exercise of phase.exercises) {
          expect(exercise.title).not.toContain("—");
          expect(exercise.body).not.toContain("—");
          expect(exercise.source).not.toContain("—");
        }
      }
    }
  });
});

describe("GOAL_PURPOSE_SETTING", () => {
  it("relabels the draft's 'Wanting vs Expecting audit' as 'Confidence Rewrite', never using the live page's own 'Wanting It vs. Expecting It' heading name for a different exercise", () => {
    const titles = GOAL_PURPOSE_SETTING.phases[0].exercises.map((e) => e.title);
    expect(titles).toContain("Confidence Rewrite");
    expect(titles.join(" ")).not.toMatch(/wanting.*expecting/i);
  });

  it("has no minimum version -- it's once per training block, not a daily habit", () => {
    expect(GOAL_PURPOSE_SETTING.minimumVersion).toBeUndefined();
  });

  it("includes the mile-22 test inside the Statement of Purpose exercise", () => {
    const statementOfPurpose = GOAL_PURPOSE_SETTING.phases[0].exercises.find((e) => e.title === "Statement of Purpose")!;
    expect(statementOfPurpose.body).toMatch(/mile-22 test/);
  });
});

describe("VISUALIZATION_PRACTICE", () => {
  it("has a Before phase that references the athlete's own Statement of Purpose from the foundation routine", () => {
    const before = VISUALIZATION_PRACTICE.phases.find((p) => p.label === "Before")!;
    expect(before.exercises.map((e) => e.body).join(" ")).toMatch(/Statement of Purpose/);
  });

  it("never names 'The Dip' and never repeats the Daily Practice 250/365 math", () => {
    expect(VISUALIZATION_PRACTICE.minimumVersion).not.toMatch(/the dip/i);
    expect(VISUALIZATION_PRACTICE.minimumVersion).not.toMatch(/250/);
    expect(VISUALIZATION_PRACTICE.minimumVersion).not.toMatch(/365/);
  });

  it("states the minimum-version principle without citing Olson's literal 35-minute figure", () => {
    expect(VISUALIZATION_PRACTICE.minimumVersion).not.toMatch(/35[- ]min/i);
    expect(VISUALIZATION_PRACTICE.minimumVersion).toMatch(/Daily Practice/);
  });
});

describe("getMentalRoutine", () => {
  it("resolves a real key", () => {
    expect(getMentalRoutine("goal-purpose-setting")?.name).toBe("Goal & Purpose Setting");
    expect(getMentalRoutine("visualization-practice")?.name).toBe("Visualization Practice");
  });

  it("returns null for an unknown key", () => {
    expect(getMentalRoutine("self-talk-training")).toBeNull();
  });
});
