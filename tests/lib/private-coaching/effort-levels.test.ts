import { describe, it, expect } from "vitest";

import { RPE_SCALE, rpeScaleLevel } from "@/lib/private-coaching/effort-levels";

describe("RPE_SCALE", () => {
  it("has exactly ten levels, 1 through 10, each with real content", () => {
    expect(RPE_SCALE).toHaveLength(10);
    expect(RPE_SCALE.map((level) => level.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const level of RPE_SCALE) {
      expect(level.shortLabel.length).toBeGreaterThan(0);
      expect(level.description.length).toBeGreaterThan(20);
    }
  });
});

describe("rpeScaleLevel", () => {
  // The three values the task's own verification plan calls out by name.
  it("resolves 2, 6, and 9 to their own distinct descriptions", () => {
    expect(rpeScaleLevel(2)?.shortLabel).toBe("Easy recovery");
    expect(rpeScaleLevel(6)?.shortLabel).toBe("Pushed a bit");
    expect(rpeScaleLevel(9)?.shortLabel).toBe("Very tough");
    // Every one of the three is a genuinely different description -- this
    // is what "the description updates in place" actually means underneath
    // the form's own one-line read of this function.
    const descriptions = [rpeScaleLevel(2)?.description, rpeScaleLevel(6)?.description, rpeScaleLevel(9)?.description];
    expect(new Set(descriptions).size).toBe(3);
  });

  it("resolves every level 1-10 to a matching value", () => {
    for (let n = 1; n <= 10; n++) {
      expect(rpeScaleLevel(n)?.value).toBe(n);
    }
  });

  it("rounds a non-integer to the nearest level, same as the completion form's own Math.round on submit", () => {
    expect(rpeScaleLevel(6.4)?.value).toBe(6);
    expect(rpeScaleLevel(6.6)?.value).toBe(7);
  });

  it("returns null for null/undefined and for a value outside 1-10", () => {
    expect(rpeScaleLevel(null)).toBeNull();
    expect(rpeScaleLevel(undefined)).toBeNull();
    expect(rpeScaleLevel(0)).toBeNull();
    expect(rpeScaleLevel(11)).toBeNull();
  });
});
