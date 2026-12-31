import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { structureSession, structureFramework, attachFrameworkStructure } from "@/lib/private-coaching/framework-structure";
import { buildFrameworkSeed, type RawFramework } from "@/lib/private-coaching/framework-seed";

const SEED_DIR = path.join(process.cwd(), "scripts/data/framework-seeds");
const FRAMEWORK_KEYS = ["canyon", "mesa", "ridge", "peak", "summit"];

describe("structureSession", () => {
  it("resolves a plain easy range with no pace", () => {
    const { structured, worksheetQuestion } = structureSession("4–5 mi easy");
    expect(structured).toEqual({ distanceMiMin: 4, distanceMiMax: 5, steps: null });
    expect(worksheetQuestion).toBeNull();
  });

  it("sums a progression + cool-down into one total, matching the task's own worked example", () => {
    const { structured } = structureSession("5 mi Kenyan-style progression run + 0.5 mi easy cool-down");
    expect(structured).toEqual({ distanceMiMin: 5.5, distanceMiMax: 5.5, steps: null });
  });

  it("ignores strides -- they never add distance", () => {
    const { structured } = structureSession("4-5 mi easy with 4 x 20 sec strides");
    expect(structured.distanceMiMin).toBe(4);
    expect(structured.distanceMiMax).toBe(5);
  });

  it("treats a continuation clause split across a newline the same as a '+' on one line", () => {
    const { structured } = structureSession("8 mi relaxed Kenyan-style progression run\n+ 1 mi easy cool-down");
    expect(structured).toEqual({ distanceMiMin: 9, distanceMiMax: 9, steps: null });
  });

  it("leaves 'Off' at null, not on the worksheet", () => {
    const { structured, worksheetQuestion } = structureSession("Off");
    expect(structured).toEqual({ distanceMiMin: null, distanceMiMax: null, steps: null });
    expect(worksheetQuestion).toBeNull();
  });

  it("leaves 'Off or X mi' at null -- asserting X would overcount the athlete's choice", () => {
    const { structured, worksheetQuestion } = structureSession("Off or 3-5 mi easy");
    expect(structured).toEqual({ distanceMiMin: null, distanceMiMax: null, steps: null });
    expect(worksheetQuestion).toBeNull();
  });

  it("flags a conditional alternative prescription to the worksheet rather than summing both branches", () => {
    const { structured, worksheetQuestion } = structureSession(
      "8 mi Kenyan-style progression run + 1 mi easy cool-down (if marathon is on a Sunday), or: 8 mi easy progressing to moderate (if marathon is on a Saturday)",
    );
    expect(structured.distanceMiMin).toBeNull();
    expect(worksheetQuestion).not.toBeNull();
  });

  it("adds the marathon's own distance on race day, plus any stated warm-up", () => {
    const { structured } = structureSession("1 mi progressive warm-up + 4 strides\nMarathon race");
    expect(structured.distanceMiMin).toBe(27.2);
    expect(structured.distanceMiMax).toBe(27.2);
  });

  it("defaults to the marathon distance when no raceDistanceMi is passed -- every call site predating Half-Marathon support keeps its exact old behavior", () => {
    const { structured } = structureSession("Marathon race");
    expect(structured.distanceMiMin).toBe(26.2);
  });

  it("adds the HALF marathon's own distance on race day when raceDistanceMi is passed, plus any stated warm-up -- this is the bug that would have added a full marathon's distance onto a half marathon's race day", () => {
    const { structured } = structureSession("1 mi progressive warm-up + 4 strides\nHalf marathon race", 13.1);
    expect(structured.distanceMiMin).toBe(14.1);
    expect(structured.distanceMiMax).toBe(14.1);
  });

  it("parses an HMP-basis percent clause the same way it parses 5k/MP -- the real regression this guards: a bare 'mp|marathon' basis alternation never matches 'HMP' at all, so this clause used to fail to parse", () => {
    const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n11–12 mi at 86–88% HMP\nNo cool-down");
    expect(structured.steps).not.toBeNull();
    const main = structured.steps!.find((s) => s.stepType === "main");
    expect(main?.targetPacePercentBasis).toBe("half");
    expect(main?.targetPacePercentMin).toBe(86);
    expect(main?.targetPacePercentMax).toBe(88);
  });

  it("parses a '10k pace' basis clause (10K backend work, Dec 2026) -- paceBasisOf used to fall through to '5k' for any basis word that wasn't hmp/mp/marathon, which would have silently mislabeled every 10K-basis session as 5K", () => {
    const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n6 mi at 85–90% 10k pace\n1 mi easy cool-down");
    expect(structured.steps).not.toBeNull();
    const main = structured.steps!.find((s) => s.stepType === "main");
    expect(main?.targetPacePercentBasis).toBe("10k");
    expect(main?.targetPacePercentMin).toBe(85);
    expect(main?.targetPacePercentMax).toBe(90);
  });

  it("resolves distance-reps stated against a 10k pace basis, including the distance-km-with-space unit convention the 10K seed library uses ('800 m', not '800m')", () => {
    const { structured } = structureSession("1.5 mi progressive warm-up + 4 strides\n5 × 800 m at 110% 10k pace with 2 min jog\n1 mi easy cool-down");
    expect(structured.steps).not.toBeNull();
    const interval = structured.steps!.find((s) => s.stepType === "interval");
    expect(interval).toMatchObject({ repetitions: 5, targetPacePercentBasis: "10k", targetPacePercentMin: 110, restS: 120 });
    // "m" (meters) converts through miles and rounds to one decimal mile,
    // same convention as every other bare-meters reps distance in this
    // file (see the "4 km at 110% MP" test above) -- not an exact 800m.
    expect(interval!.distanceM).toBeCloseTo(0.5 * 1609.344, 1);
  });

  it("adds the 10K's own race distance on race day, the same way Half-Marathon support added its own -- the 10K seed library's own race-day idiom carries a (trivial, non-structured) percent clause the marathon/half idiom never does ('10k race at 100% 10k pace'), which must not accidentally block the distance resolution", () => {
    const { structured } = structureSession("1.5 mi progressive warm-up + 4 strides\n10k race at 100% 10k pace\n1 mi easy cool-down", 6.2);
    expect(structured.distanceMiMin).toBe(1.5 + 6.2 + 1);
    expect(structured.distanceMiMax).toBe(1.5 + 6.2 + 1);
    expect(structured.steps).toBeNull();
  });

  it("resolves a cool-down clause sitting on its own internal line after the race-day clause is stripped out -- DISTANCE_TOKEN's own anchor used to only match the very start of the whole string, silently dropping a distance token that starts a later line with no leading '+'", () => {
    const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n10k race at 100% 10k pace\n2 mi easy cool-down", 6.2);
    expect(structured.distanceMiMin).toBe(1 + 6.2 + 2);
  });

  it("structures an alternating-km leg whose basis word is followed by the spelled-out word 'pace' ('100% 10k pace', not bare '100% 10k') -- parseAlternatingReps's own leg pattern had no rest-of-clause left to consume a trailing 'pace' word, unlike the single-leg reps parsers (via REST_CLAUSE's own '(?:\\s+pace)?')", () => {
    const { structured, worksheetQuestion } = structureSession(
      "1 mi progressive warm-up + 4 strides\n6 × (1 km at 100% 10k pace, 1 km at 90% 10k pace)\n0.5 mi easy cool-down",
    );
    expect(worksheetQuestion).toBeNull();
    const [leg1, leg2] = structured.steps!.slice(1, 3);
    expect(leg1).toMatchObject({ targetPacePercentBasis: "10k", targetPacePercentMin: 100, repetitions: 6 });
    expect(leg2).toMatchObject({ targetPacePercentBasis: "10k", targetPacePercentMin: 90, repetitions: 6 });
  });

  describe("10K's own 'easy long run, finishing moderate' shape", () => {
    it("structures the run's own full distance and percent window as one main step, with no invented split between the easy and moderate portions", () => {
      const { structured, worksheetQuestion } = structureSession("9.5 mi easy long run, finishing moderate at 70–80% 10k pace");
      expect(worksheetQuestion).toBeNull();
      expect(structured.distanceMiMin).toBe(9.5);
      expect(structured.distanceMiMax).toBe(9.5);
      expect(structured.steps).toHaveLength(1);
      expect(structured.steps![0]).toMatchObject({ stepType: "main", targetPacePercentBasis: "10k", targetPacePercentMin: 70, targetPacePercentMax: 80, repetitions: null });
    });

    it("works at the smallest authored distance too (well under the 10mi long-run distance threshold), relying on the prose's own literal 'long run' wording", () => {
      const { structured } = structureSession("5 mi easy long run, finishing moderate at 70–80% 10k pace");
      expect(structured.distanceMiMin).toBe(5);
    });
  });

  it("resolves a continuous warm-up/main/cool-down structure stated entirely in miles", () => {
    const { structured, worksheetQuestion } = structureSession("2 mi progressive warm-up + 4 strides / 7 mi at 85% 5k / 2 mi easy cool-down");
    expect(structured.distanceMiMin).toBe(11);
    expect(structured.distanceMiMax).toBe(11);
    expect(structured.steps).toHaveLength(3);
    expect(structured.steps?.[1]).toMatchObject({ stepType: "main", targetPacePercentBasis: "5k", targetPacePercentMin: 85, targetPacePercentMax: null });
    expect(worksheetQuestion).toBeNull();
  });

  it("converts a km main segment to miles rounded to one decimal, matching the task's own worked example", () => {
    const { structured } = structureSession("1.5 mi progressive warm-up + 4 strides\n4 km at 110% MP\n0.5 mi easy cool-down");
    expect(structured.distanceMiMin).toBe(4.5);
    expect(structured.steps?.[1].distanceM).toBeCloseTo(2.5 * 1609.344, 1);
  });

  it("sums a chain of continuous MP-progression segments stated in miles", () => {
    const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n6 mi at 90% MP\n5 mi at 92% MP\n5 mi at 94% MP\n4-5 mi at 96% MP");
    expect(structured.distanceMiMin).toBe(1 + 6 + 5 + 5 + 4);
    expect(structured.distanceMiMax).toBe(1 + 6 + 5 + 5 + 5);
    expect(structured.steps).toHaveLength(5);
  });

  it("populates step-level pace/duration/reps/rest for a time-based main set but leaves the day total permanently null, not a worksheet question", () => {
    const { structured, worksheetQuestion } = structureSession(
      "2 mi progressive warm-up + 4 strides / 10 x 3 min at 90-92% 5k pace with 45 sec jog / 2 mi easy cool-down",
    );
    expect(structured.distanceMiMin).toBeNull();
    expect(structured.steps).toHaveLength(3);
    const main = structured.steps?.[1];
    expect(main).toMatchObject({ stepType: "interval", durationS: 180, repetitions: 10, restS: 45, targetPacePercentBasis: "5k", targetPacePercentMin: 90, targetPacePercentMax: 92 });
    // Depends on the athlete's own fitness estimate -- no single number is
    // right for every athlete, so this isn't something to ask Brody for.
    expect(worksheetQuestion).toBeNull();
  });

  it("resolves distance-based reps fully, since no pace assumption is needed", () => {
    const { structured, worksheetQuestion } = structureSession(
      "1 mi progressive warm-up + 4 strides\n8 x 1 km at 103-105% MP with 2 min jog\n0.5 mi easy cool-down",
    );
    expect(structured.distanceMiMin).not.toBeNull();
    expect(structured.steps?.[1]).toMatchObject({ stepType: "interval", repetitions: 8, targetPacePercentMin: 103, targetPacePercentMax: 105 });
    expect(worksheetQuestion).toBeNull();
  });

  it("falls through to the worksheet for a nested multi-set structure rather than guessing", () => {
    const { structured, worksheetQuestion } = structureSession(
      "1.5 mi progressive warm-up + 4 strides\n4 sets of:\n3 min at 98% 5k, 1 min jog\n2 min at 100% 5k, 1 min jog\n1 min at 102% 5k, 3 min jog\n1.5 mi easy cool-down",
    );
    expect(structured).toEqual({ distanceMiMin: null, distanceMiMax: null, steps: null });
    expect(worksheetQuestion).not.toBeNull();
  });

  it("falls through to the worksheet for a hybrid distance/time chain rather than guessing", () => {
    const { structured, worksheetQuestion } = structureSession(
      "1.5 mi progressive warm-up + 4 strides\n4 km at 101% MP, 2 min walk, 1 km at 105% MP, 2 min walk\n2 mi easy cool-down",
    );
    expect(structured.distanceMiMin).toBeNull();
    expect(worksheetQuestion).not.toBeNull();
  });

  describe("alternating-leg reps -- 'N x (D1 at P1%, D2 at P2%)'", () => {
    it("structures a 1km/1km HMP alternating-kilometer session into two real interval steps, not a bogus Table 4.2 single step", () => {
      const { structured, worksheetQuestion } = structureSession(
        "1.5 mi progressive warm-up + 4 strides\n6 x (1 km at 95% HMP, 1 km at 80-85% HMP)\n1 mi easy cool-down",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.steps).toHaveLength(4); // warmup, fast leg, float leg, cooldown
      const [fastLeg, floatLeg] = structured.steps!.slice(1, 3);
      expect(fastLeg).toMatchObject({ stepType: "interval", repetitions: 6, repetitionsMax: null, targetPacePercentBasis: "half", targetPacePercentMin: 95, targetPacePercentMax: null, restS: null });
      expect(floatLeg).toMatchObject({ stepType: "interval", repetitions: 6, repetitionsMax: null, targetPacePercentBasis: "half", targetPacePercentMin: 80, targetPacePercentMax: 85, restS: null });
      // km->mi rounds to one decimal, same convention as the existing
      // single-leg distance-reps parser (see the "4 km at 110% MP" test
      // above) -- 1 km rounds to 0.6 mi, not an exact 1000 m.
      expect(fastLeg!.distanceM).toBeCloseTo(0.6 * 1609.344, 1);
      expect(floatLeg!.distanceM).toBeCloseTo(0.6 * 1609.344, 1);
      // 1.5 warmup + 6 x (0.6mi + 0.6mi) + 1 cooldown
      expect(structured.distanceMiMin).toBeCloseTo(1.5 + 0.6 * 2 * 6 + 1, 1);
    });

    it("structures a 2km/1km MP alternating session (beginner float 80-85%)", () => {
      const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n5 x (2 km at 108% MP, 1 km at 80-85% MP)\n1 mi easy cool-down");
      const [fastLeg, floatLeg] = structured.steps!.slice(1, 3);
      expect(fastLeg).toMatchObject({ targetPacePercentBasis: "marathon", targetPacePercentMin: 108, targetPacePercentMax: null, repetitions: 5 });
      expect(floatLeg).toMatchObject({ targetPacePercentBasis: "marathon", targetPacePercentMin: 80, targetPacePercentMax: 85, repetitions: 5 });
      expect(fastLeg!.distanceM).toBeCloseTo(1.2 * 1609.344, 1);
      expect(floatLeg!.distanceM).toBeCloseTo(0.6 * 1609.344, 1);
    });

    it("structures a 3km/1km advanced alternating session (float 85-90%)", () => {
      const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n4 x (3 km at 107% HMP, 1 km at 85-90% HMP)\n1 mi easy cool-down");
      const [fastLeg, floatLeg] = structured.steps!.slice(1, 3);
      expect(fastLeg!.distanceM).toBeCloseTo(1.9 * 1609.344, 1);
      expect(floatLeg).toMatchObject({ targetPacePercentBasis: "half", targetPacePercentMin: 85, targetPacePercentMax: 90, repetitions: 4 });
    });

    it("structures a 1km/1km 5k-basis alternating session (basis coverage: 5k, not just HMP/MP)", () => {
      const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n8 x (1 km at 100% 5k, 1 km at 75-80% 5k)\n1 mi easy cool-down");
      const [fastLeg, floatLeg] = structured.steps!.slice(1, 3);
      expect(fastLeg).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 100 });
      expect(floatLeg).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 75, targetPacePercentMax: 80 });
    });

    it("handles a reps range ('4-6 x (...)')", () => {
      const { structured } = structureSession("1 mi progressive warm-up + 4 strides\n4-6 x (1 km at 95% HMP, 1 km at 80-85% HMP)\n1 mi easy cool-down");
      const [fastLeg] = structured.steps!.slice(1, 2);
      expect(fastLeg).toMatchObject({ repetitions: 4, repetitionsMax: 6 });
    });
  });

  describe("trailing descriptive clause after a single continuous percent segment", () => {
    it("resolves Ridge's '12-13 mi at 80% 5k, optionally through rolling hills' long run instead of routing to the worksheet", () => {
      const { structured, worksheetQuestion } = structureSession(
        "1.5 mi progressive warm-up + 4 strides\n12-13 mi at 80% 5k, optionally through rolling hills\n1 mi easy cool-down",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.distanceMiMin).toBe(1.5 + 12 + 1);
      expect(structured.distanceMiMax).toBe(1.5 + 13 + 1);
      const mainStep = structured.steps?.[1];
      expect(mainStep).toMatchObject({ targetPacePercentBasis: "5k", targetPacePercentMin: 80, instructions: "optionally through rolling hills" });
    });

    it("still routes a real mid-chain ambiguity to the worksheet (trailing-descriptor strip is last-part-only)", () => {
      const { worksheetQuestion } = structureSession(
        "1.5 mi progressive warm-up + 4 strides\noptionally through rolling hills, 12-13 mi at 80% 5k\n1 mi easy cool-down",
      );
      expect(worksheetQuestion).not.toBeNull();
    });

    it("strips a trailing parenthetical aside after a reps clause ('(optionally on XC terrain)') instead of routing to the worksheet", () => {
      const { structured, worksheetQuestion } = structureSession(
        "2 mi progressive warm-up + 4 strides\n5 x 2 km at 95% 5k with 3-4 min jog (optionally on XC terrain)\n2 mi easy cool-down",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.steps?.[1]).toMatchObject({ stepType: "interval", repetitions: 5, targetPacePercentBasis: "5k", targetPacePercentMin: 95 });
    });
  });

  describe("distance-reps and rest-clause widening ('mi' unit, 'walk' rest)", () => {
    it("accepts 'mi' as a reps distance unit, not just km/m", () => {
      const { structured, worksheetQuestion } = structureSession(
        "1 mi progressive warm-up + 4 strides\n3 × 2 mi at 100% HMP with 2–3 min jog\n0.5 mi easy cool-down",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.steps?.[1]).toMatchObject({ stepType: "interval", repetitions: 3, targetPacePercentBasis: "half", targetPacePercentMin: 100 });
      expect(structured.steps?.[1].distanceM).toBeCloseTo(2 * 1609.344, 1);
    });

    it("accepts 'walk' as a rest word, not just 'jog'", () => {
      const { structured, worksheetQuestion } = structureSession(
        "2 mi progressive warm-up + 4 strides\n6 x 2 km at 86-88% 5k pace with 2 min walk\n2 mi easy cool-down",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.steps?.[1]).toMatchObject({ stepType: "interval", repetitions: 6, targetPacePercentBasis: "5k", targetPacePercentMin: 86, targetPacePercentMax: 88, restS: 120 });
    });

    it("accepts a combined 'walk/jog' rest word", () => {
      const { structured, worksheetQuestion } = structureSession(
        "2 mi progressive warm-up + 4 strides\n8 × 800m at 100% 5k with 2–3 min walk/jog\n2 mi easy cool-down",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.steps?.[1]).toMatchObject({ stepType: "interval", repetitions: 8, restS: 120, restMaxS: 180 });
    });
  });

  describe("alternating-leg reps with a real stated rest per leg (distinct from the float-recovery form)", () => {
    it("captures each leg's own rest instead of discarding it, and classifies as Intervals (not Cruise Intervals) since a real rest is stated", () => {
      const { structured, worksheetQuestion } = structureSession(
        "2 mi progressive warm-up + 4 strides\n4 x (1 km at 95% 5k, 2 min jog, 1 km at 100% 5k, 4 min jog)\n2 mi easy cool-down",
      );
      expect(worksheetQuestion).toBeNull();
      const [leg1, leg2] = structured.steps!.slice(1, 3);
      expect(leg1).toMatchObject({ targetPacePercentMin: 95, repetitions: 4, restS: 120 });
      expect(leg2).toMatchObject({ targetPacePercentMin: 100, repetitions: 4, restS: 240 });
    });
  });

  describe("embedded-pickups fartlek day ('X mi easy with N min of (pickup, float) in the middle')", () => {
    it("structures the base distance and the pickup block without inventing a whole-number rep count", () => {
      const { structured, worksheetQuestion } = structureSession("6-8 mi easy with 15 min of (1 min at ~95% 5k effort, 3 min easy) in the middle");
      expect(worksheetQuestion).toBeNull();
      expect(structured.distanceMiMin).toBe(6);
      expect(structured.distanceMiMax).toBe(8);
      expect(structured.steps).toHaveLength(2);
      const [main, pickup] = structured.steps!;
      expect(main).toMatchObject({ stepType: "main", targetPacePercentBasis: null, repetitions: null });
      expect(pickup).toMatchObject({ stepType: "interval", durationS: 15 * 60, targetPacePercentBasis: "5k", targetPacePercentMin: 95, repetitions: null });
    });

    it("handles the 'easy to moderate' base-effort and 'easy to moderate' float-effort variants", () => {
      const { structured, worksheetQuestion } = structureSession(
        "8–10 mi easy to moderate with 18 min of (1 min at ~95% 5k effort, 3 min easy to moderate) in the middle",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.distanceMiMin).toBe(8);
      expect(structured.distanceMiMax).toBe(10);
      expect(structured.steps?.[1]).toMatchObject({ durationS: 18 * 60, targetPacePercentMin: 95 });
    });

    it("handles the 'easy progressing to moderate' base-effort variant with a single (non-range) overall distance", () => {
      const { structured, worksheetQuestion } = structureSession(
        "7 mi easy progressing to moderate with 17 min of (1 min at ~95% 5k effort, 3 min moderate) in the middle",
      );
      expect(worksheetQuestion).toBeNull();
      expect(structured.distanceMiMin).toBe(7);
      expect(structured.distanceMiMax).toBe(7);
    });
  });
});

describe("structureFramework", () => {
  const rawFixture: RawFramework = {
    framework: "fixture",
    source: "test fixture",
    distance: "marathon",
    duration_weeks: 1,
    variants: [{ id: "fixture-40", peak_mileage: 40, initial_mileage: 25 }],
    phases: [{ name: "general", weeks: [1] }],
    weeks: [
      {
        week: 1,
        phase: "general",
        goal_mileage: { "fixture-40": "25-30" },
        days: [
          { day: "M", sessions: [{ slot: "single", workout: "4-5 mi easy", difficulty: null }] },
          { day: "T", sessions: [{ slot: "single", workout: "Off", difficulty: null }] },
          { day: "W", sessions: [{ slot: "single", workout: "2 mi progressive warm-up + 4 strides / 7 mi at 85% 5k / 2 mi easy cool-down", difficulty: "7-8/10" }] },
          { day: "T", sessions: [{ slot: "single", workout: "Off or 3-5 mi very easy", difficulty: null }] },
          { day: "F", sessions: [{ slot: "single", workout: "5-7 mi easy", difficulty: null }] },
          { day: "S", sessions: [{ slot: "single", workout: "10-11 mi easy through rolling hills", difficulty: "5/10" }] },
          { day: "S", sessions: [{ slot: "single", workout: "Off", difficulty: null }] },
        ],
      },
    ],
  };

  it("produces one structured result per raw session, in the same traversal order buildFrameworkSeed uses", () => {
    const { structured, worksheet } = structureFramework(rawFixture);
    expect(structured).toHaveLength(7);
    expect(worksheet).toHaveLength(0);
    expect(structured[0]).toEqual({ distanceMiMin: 4, distanceMiMax: 5, steps: null });
    expect(structured[2].distanceMiMin).toBe(11);
    expect(structured[2].steps).toHaveLength(3);
  });

  it("attachFrameworkStructure merges by index without altering buildFrameworkSeed's own output shape", () => {
    const plan = buildFrameworkSeed(rawFixture);
    const { plan: enriched, worksheet } = attachFrameworkStructure(plan, rawFixture);
    expect(worksheet).toHaveLength(0);
    expect(enriched.days).toHaveLength(plan.days.length);
    expect(enriched.days[0].notes).toBe(plan.days[0].notes);
    expect(enriched.days[0].distanceMiMin).toBe(4);
    expect(enriched.days[2].distanceMiMin).toBe(11);
    expect(enriched.days[2].steps).toHaveLength(3);
    // Every other SeedDay field survives the merge untouched.
    expect(enriched.days[2].difficultyLabel).toBe(plan.days[2].difficultyLabel);
  });

  it("throws if the structured array and buildFrameworkSeed's days array ever disagree in length", () => {
    const plan = buildFrameworkSeed(rawFixture);
    const mismatched = { ...plan, days: plan.days.slice(1) };
    expect(() => attachFrameworkStructure(mismatched, rawFixture)).toThrow(/traversal mismatch/);
  });
});

describe("coverage over the real seed files", () => {
  it("gives every real session either a distance, a deliberate off/off-or null, or a worksheet entry -- never a silent gap", () => {
    let total = 0;
    for (const key of FRAMEWORK_KEYS) {
      const raw = JSON.parse(readFileSync(path.join(SEED_DIR, `${key}.json`), "utf8")) as RawFramework;
      for (const week of raw.weeks) {
        for (const day of week.days) {
          for (const session of day.sessions) {
            total++;
            const { structured, worksheetQuestion } = structureSession(session.workout);
            const isDeliberateNull = /^off\.?$/i.test(session.workout.trim()) || /^off\s+or\b/i.test(session.workout.trim());
            const accountedFor = structured.distanceMiMin != null || structured.steps != null || worksheetQuestion != null || isDeliberateNull;
            expect(accountedFor, `unaccounted session: ${JSON.stringify(session.workout)}`).toBe(true);
          }
        }
      }
    }
    expect(total).toBe(800);
  });

  it("never computes an implausible distance (<=0 or >35mi) for any real session", () => {
    for (const key of FRAMEWORK_KEYS) {
      const raw = JSON.parse(readFileSync(path.join(SEED_DIR, `${key}.json`), "utf8")) as RawFramework;
      for (const week of raw.weeks) {
        for (const day of week.days) {
          for (const session of day.sessions) {
            const { structured } = structureSession(session.workout);
            if (structured.distanceMiMin != null) {
              expect(structured.distanceMiMin).toBeGreaterThan(0);
              expect(structured.distanceMiMin).toBeLessThanOrEqual(35);
            }
            if (structured.distanceMiMax != null) {
              expect(structured.distanceMiMax).toBeGreaterThanOrEqual(structured.distanceMiMin ?? 0);
            }
          }
        }
      }
    }
  });
});
