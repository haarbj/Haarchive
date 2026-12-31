import { describe, expect, it } from "vitest";

import { athleteProfileSchema } from "@/lib/validation/athlete-profile";

describe("athleteProfileSchema", () => {
  it("accepts sex alone, with no birth year, weight, or mileage filled in -- the real bug this guards against", () => {
    // A coached athlete who's never touched the fitness-basics fields
    // (birthYear/weightLb/currentWeeklyMileage are optional, matching the
    // nullable athlete_profiles columns) must still be able to save sex
    // on its own -- this form submits the whole FormData on every field
    // change, so any one of these being required blocked every other
    // field too.
    const result = athleteProfileSchema.safeParse({
      birthYear: undefined,
      weightLb: undefined,
      currentWeeklyMileage: undefined,
      daysPerWeek: "5",
      sex: "female",
    });
    expect(result.success).toBe(true);
  });

  it("still accepts a fully filled-in profile", () => {
    const result = athleteProfileSchema.safeParse({
      birthYear: "1995",
      weightLb: "140",
      currentWeeklyMileage: "35",
      daysPerWeek: "6",
      sex: "male",
    });
    expect(result.success).toBe(true);
  });

  it("still rejects an out-of-range value when one of these fields IS provided", () => {
    const result = athleteProfileSchema.safeParse({
      birthYear: "1800",
      weightLb: undefined,
      currentWeeklyMileage: undefined,
      daysPerWeek: "5",
    });
    expect(result.success).toBe(false);
  });
});
