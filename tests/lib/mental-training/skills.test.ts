import { describe, expect, it } from "vitest";

import { MENTAL_SKILLS, SITUATION_LIBRARY, WORK_ON_OPTIONS, getMentalSkill } from "@/lib/mental-training/skills";

describe("MENTAL_SKILLS", () => {
  it("has exactly nine skills, the MVP curriculum (Ruling 1)", () => {
    expect(MENTAL_SKILLS).toHaveLength(9);
  });

  it("never lists Confidence & Self-Belief or Emotional Regulation as standalone skills (deferred per Ruling 1)", () => {
    const names = MENTAL_SKILLS.map((s) => s.name.toLowerCase());
    expect(names).not.toContain("confidence & self-belief");
    expect(names).not.toContain("emotional regulation");
  });

  it("every skill has a non-empty introduction answering what/why/what-to-do, and no em dashes", () => {
    for (const skill of MENTAL_SKILLS) {
      expect(skill.introduction.length).toBeGreaterThan(0);
      expect(skill.introduction).not.toContain("—");
      expect(skill.scope).not.toContain("—");
    }
  });

  it("Visualization depends on Goal Setting being staged first (a real dependency, not just product sequencing)", () => {
    const goalSetting = getMentalSkill("goal-setting-motivation")!;
    const visualization = getMentalSkill("visualization-imagery")!;
    expect(goalSetting.stage).toBe("foundation");
    expect(visualization.stage).toBe("preparation");
  });
});

describe("WORK_ON_OPTIONS", () => {
  it("has the eight situation-based discovery choices from the needs map", () => {
    expect(WORK_ON_OPTIONS).toHaveLength(8);
    expect(WORK_ON_OPTIONS.map((o) => o.label)).toContain("Building consistency");
    expect(WORK_ON_OPTIONS.map((o) => o.label)).toContain("Exploring the mental side of running");
  });

  it("every option links to at least one real skill", () => {
    for (const option of WORK_ON_OPTIONS) {
      expect(option.skillKeys.length).toBeGreaterThan(0);
      for (const key of option.skillKeys) expect(getMentalSkill(key)).not.toBeNull();
    }
  });

  it("every one of the nine skills is reachable from at least one discovery choice (fix: four skills were previously unreachable because the index only ever linked to skillKeys[0])", () => {
    const reachable = new Set(WORK_ON_OPTIONS.flatMap((o) => o.skillKeys));
    for (const skill of MENTAL_SKILLS) {
      expect(reachable.has(skill.key)).toBe(true);
    }
  });
});

describe("SITUATION_LIBRARY", () => {
  it("has real situations, each mapping to at least one real skill", () => {
    expect(SITUATION_LIBRARY.length).toBeGreaterThan(0);
    for (const entry of SITUATION_LIBRARY) {
      expect(entry.skillKeys.length).toBeGreaterThan(0);
      for (const key of entry.skillKeys) expect(getMentalSkill(key)).not.toBeNull();
    }
  });
});
