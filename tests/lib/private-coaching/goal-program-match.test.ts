import { describe, expect, it } from "vitest";
import {
  eventDistanceLabel,
  eventDistanceMeters,
  goalDistanceLabel,
  isGoalProgramDistanceMismatch,
  checkImpliedGoalPacePlausibility,
  formatGoalProgramWarning,
  type GoalProgramAdvisory,
} from "@/lib/private-coaching/goal-program-match";

describe("eventDistanceLabel / eventDistanceMeters", () => {
  it("resolves the four real event_distance values ever set anywhere in this codebase", () => {
    expect(eventDistanceLabel("marathon")).toBe("Marathon");
    expect(eventDistanceLabel("half-marathon")).toBe("Half Marathon");
    expect(eventDistanceLabel("10k")).toBe("10K");
    expect(eventDistanceLabel("5k")).toBe("5K");
    expect(eventDistanceMeters("marathon")).toBe(42195);
    expect(eventDistanceMeters("half-marathon")).toBe(21097);
    expect(eventDistanceMeters("10k")).toBe(10000);
    expect(eventDistanceMeters("5k")).toBe(5000);
  });

  it("is case/whitespace tolerant (DB free text, not a closed enum)", () => {
    expect(eventDistanceLabel(" Marathon ")).toBe("Marathon");
    expect(eventDistanceLabel("HALF-MARATHON")).toBe("Half Marathon");
  });

  it("returns null for null/unrecognized event_distance -- never guesses", () => {
    expect(eventDistanceLabel(null)).toBeNull();
    expect(eventDistanceMeters(null)).toBeNull();
    expect(eventDistanceLabel("8k")).toBeNull();
    expect(eventDistanceMeters("something a coach typed")).toBeNull();
  });
});

describe("goalDistanceLabel", () => {
  it("reads back GOAL_DISTANCES' own labels for a known distance_m", () => {
    expect(goalDistanceLabel(21097)).toBe("Half Marathon");
    expect(goalDistanceLabel(42195)).toBe("Marathon");
    expect(goalDistanceLabel(5000)).toBe("5K");
  });

  it("snaps a slightly-off distance_m to its nearest real-world match -- the actual staging discrepancy (21098 vs GOAL_DISTANCES' own 21097)", () => {
    expect(goalDistanceLabel(21098)).toBe("Half Marathon");
  });

  it("snaps a wildly different distance_m to its nearest neighbor rather than refusing to label it", () => {
    expect(goalDistanceLabel(15000)).toBe("10K"); // nearer to 10000 than to 21097
  });
});

describe("isGoalProgramDistanceMismatch", () => {
  it("true when program event and goal distance resolve to different known distances -- the Jillian Zhu case (marathon program, half goal)", () => {
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "marathon", goalDistanceM: 21097 })).toBe(true);
  });

  it("false when they match", () => {
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "marathon", goalDistanceM: 42195 })).toBe(false);
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "half-marathon", goalDistanceM: 21097 })).toBe(false);
  });

  it("false when they match despite the goal's own rounding drift (21098 vs the canonical 21097) -- the real bug a raw-meters equality check would have produced", () => {
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "half-marathon", goalDistanceM: 21098 })).toBe(false);
  });

  it("false (not flagged) when the program's event_distance doesn't resolve -- nothing solid to compare, never a guessed mismatch", () => {
    expect(isGoalProgramDistanceMismatch({ programEventDistance: null, goalDistanceM: 21097 })).toBe(false);
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "8k", goalDistanceM: 21097 })).toBe(false);
  });

  it("10K goal vs 10K program: no warning; 10K goal vs a different program: mismatch -- confirms the guard is already generic, not marathon/half-specific", () => {
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "10k", goalDistanceM: 10000 })).toBe(false);
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "10k", goalDistanceM: 42195 })).toBe(true);
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "marathon", goalDistanceM: 10000 })).toBe(true);
  });

  it("still a real mismatch when the goal's distance_m snaps to a genuinely different nearest distance", () => {
    expect(isGoalProgramDistanceMismatch({ programEventDistance: "marathon", goalDistanceM: 15000 })).toBe(true);
  });
});

describe("checkImpliedGoalPacePlausibility", () => {
  it("null when there's no recent race result to project from -- not flagged, not cleared, nothing to check against", () => {
    expect(checkImpliedGoalPacePlausibility({ goalDistanceM: 21097, goalTimeS: 5400, mostRecentRace: null })).toBeNull();
  });

  it("implausible when the stated goal time is faster than the athlete's own most recent race predicts", () => {
    // A 22:00 5K (1320s) predicts roughly a 1:42-1:43 half via the same
    // Riegel exponent predictRaceTime uses elsewhere (pace-reference.ts) --
    // a stated half-marathon goal of 1:20:00 is well inside "faster than
    // current evidence supports."
    const result = checkImpliedGoalPacePlausibility({
      goalDistanceM: 21097,
      goalTimeS: 80 * 60,
      mostRecentRace: { raceName: "Turkey Trot 5K", raceDate: "Nov 27, 2026", distanceM: 5000, finishTimeS: 1320 },
    });
    expect(result?.implausible).toBe(true);
    expect(result?.predictedTimeS).toBeGreaterThan(80 * 60);
    expect(result?.predictedFromRaceLabel).toBe("Turkey Trot 5K · Nov 27, 2026");
  });

  it("not implausible when the stated goal time is slower than (or matches) the race-equivalence prediction", () => {
    const result = checkImpliedGoalPacePlausibility({
      goalDistanceM: 21097,
      goalTimeS: 135 * 60,
      mostRecentRace: { raceName: "Turkey Trot 5K", raceDate: "Nov 27, 2026", distanceM: 5000, finishTimeS: 1320 },
    });
    expect(result?.implausible).toBe(false);
  });
});

describe("formatGoalProgramWarning", () => {
  const base: GoalProgramAdvisory = {
    athleteId: "a1",
    athleteName: "Jillian Zhu",
    goalRaceName: "City Half",
    goalDistanceLabel: "Half Marathon",
    goalTimeLabel: "1:35:00",
    programEventLabel: "Marathon",
    distanceMismatch: true,
  };

  it("names the athlete, goal distance and time, program event, and the mismatch -- the task's own exact requirement", () => {
    const text = formatGoalProgramWarning(base);
    expect(text).toContain("Jillian Zhu");
    expect(text).toContain("Half Marathon in 1:35:00");
    expect(text).toContain("City Half");
    expect(text).toContain("Marathon");
  });

  it("omits the goal time clause when no goal time is set", () => {
    const text = formatGoalProgramWarning({ ...base, goalTimeLabel: null });
    expect(text).toBe("Jillian Zhu's active goal is Half Marathon (City Half), but this program builds toward Marathon.");
  });

  it("includes the implied-pace clause when flagged, in addition to or independent of a distance mismatch", () => {
    const text = formatGoalProgramWarning({
      ...base,
      distanceMismatch: false,
      programEventLabel: "Half Marathon",
      impliedPaceImplausible: { predictedTimeLabel: "1:42:30", predictedFromRaceLabel: "Turkey Trot 5K · Nov 27, 2026" },
    });
    expect(text).toContain("faster than their most recent race");
    expect(text).toContain("Turkey Trot 5K · Nov 27, 2026");
    expect(text).toContain("1:42:30");
    expect(text).not.toContain("but this program builds toward");
  });
});
