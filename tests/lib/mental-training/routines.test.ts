import { describe, expect, it } from "vitest";

import {
  ATTENTION_PRESENT_MOMENT,
  CONSISTENCY_FOUNDATIONS,
  GOAL_PURPOSE_SETTING,
  MENTAL_ROUTINES,
  RACE_PREPARATION,
  RESPONDING_TO_ADVERSITY,
  SEGMENT_STRATEGY,
  SELF_TALK_CUE_DEVELOPMENT,
  THOUGHT_REGULATION_IF_THEN,
  VISUALIZATION_PRACTICE,
  depthLabel,
  getMentalRoutine,
  getMentalRoutineForSkill,
} from "@/lib/mental-training/routines";
import { MENTAL_SKILLS, getMentalSkill } from "@/lib/mental-training/skills";

describe("MENTAL_ROUTINES", () => {
  it("carries exactly nine routines, one per MVP skill, existing keys preserved and never renamed", () => {
    expect(MENTAL_ROUTINES).toHaveLength(9);
    expect(MENTAL_ROUTINES.map((r) => r.key)).toContain("goal-purpose-setting");
    expect(MENTAL_ROUTINES.map((r) => r.key)).toContain("visualization-practice");
  });

  it("every routine's skillKey maps back to a real skill, and every skill maps to a real routine", () => {
    for (const routine of MENTAL_ROUTINES) {
      expect(getMentalSkill(routine.skillKey)).not.toBeNull();
    }
    for (const skill of MENTAL_SKILLS) {
      expect(getMentalRoutineForSkill(skill.key)?.key).toBe(skill.routineKey);
    }
  });

  it("every routine carries situation, outcome, estimated time, and the Learn/Rehearse/Use/Reflect structure", () => {
    for (const routine of MENTAL_ROUTINES) {
      expect(routine.situation.length).toBeGreaterThan(0);
      expect(routine.outcome.length).toBeGreaterThan(0);
      expect(routine.estimatedMinutes.length).toBeGreaterThan(0);
      expect(routine.learn.length).toBeGreaterThan(0);
      expect(routine.rehearse.length).toBeGreaterThan(0);
      expect(routine.use.length).toBeGreaterThan(0);
      expect(routine.reflectPrompt.length).toBeGreaterThan(0);
      expect(routine.version).toBe("1");
    }
  });

  it("has no em dashes anywhere in user-visible copy", () => {
    for (const routine of MENTAL_ROUTINES) {
      const strings = [
        routine.situation,
        routine.outcome,
        routine.estimatedMinutes,
        routine.frequency,
        routine.learn,
        routine.use,
        routine.reflectPrompt,
        routine.guidance,
        routine.normalization ?? "",
        routine.minimumVersion ?? "",
        routine.advanced?.title ?? "",
        routine.advanced?.body ?? "",
      ];
      for (const s of strings) expect(s).not.toContain("—");
      for (const exercise of routine.rehearse) {
        expect(exercise.title).not.toContain("—");
        expect(exercise.body).not.toContain("—");
        expect(exercise.source).not.toContain("—");
      }
      for (const exercise of routine.advanced?.exercises ?? []) {
        expect(exercise.title).not.toContain("—");
        expect(exercise.body).not.toContain("—");
      }
    }
  });

  // Prompt 4 gave Thought Regulation & If-Then Planning a real trackable
  // action (saving an if-then plan), where it previously had none -- this
  // assertion is updated deliberately, not loosened, to match that
  // intentional change.
  it("marks exactly a trackable action for the four artifact-bearing skills, and none for the rest", () => {
    const withArtifacts = MENTAL_ROUTINES.filter((r) => r.hasTrackableAction);
    expect(withArtifacts.map((r) => r.key).sort()).toEqual(
      ["goal-purpose-setting", "segment-strategy", "self-talk-cue-development", "thought-regulation-if-then"].sort(),
    );
    expect(GOAL_PURPOSE_SETTING.artifactType).toBe("purpose_statement");
    expect(SELF_TALK_CUE_DEVELOPMENT.artifactType).toBe("cue_words");
    expect(SEGMENT_STRATEGY.artifactType).toBe("segment_strategy");
    expect(THOUGHT_REGULATION_IF_THEN.artifactType).toBe("if_then_plan");
    for (const routine of MENTAL_ROUTINES) {
      if (!routine.hasTrackableAction) expect(routine.artifactType).toBeUndefined();
    }
  });

  it("gives Advanced depth only to the four skills the taxonomy flags (Visualization, Segment Strategy, Race Preparation, Responding to Adversity)", () => {
    const withAdvanced = MENTAL_ROUTINES.filter((r) => r.advanced).map((r) => r.key);
    expect(withAdvanced.sort()).toEqual(["race-preparation", "responding-to-adversity", "segment-strategy", "visualization-practice"].sort());
  });
});

describe("GOAL_PURPOSE_SETTING", () => {
  it("relabels the draft's 'Wanting vs Expecting audit' as 'Confidence Rewrite', never using the live page's own 'Wanting It vs. Expecting It' heading name for a different exercise", () => {
    const titles = GOAL_PURPOSE_SETTING.rehearse.map((e) => e.title);
    expect(titles).toContain("Confidence Rewrite");
    expect(titles.join(" ")).not.toMatch(/wanting.*expecting/i);
  });

  it("reframes the Elephant Buzz Check as reflection, not a pass/fail validity test", () => {
    const check = GOAL_PURPOSE_SETTING.rehearse.find((e) => e.title === "Elephant Buzz Check")!;
    expect(check.body).toMatch(/not a validated measure of goal quality/i);
  });

  it("has no minimum version -- it's once per training block, not a daily habit", () => {
    expect(GOAL_PURPOSE_SETTING.minimumVersion).toBeUndefined();
  });

  it("includes the mile-22 test inside the Statement of Purpose exercise, and ties it to the saveable artifact", () => {
    const statementOfPurpose = GOAL_PURPOSE_SETTING.rehearse.find((e) => e.title === "Statement of Purpose")!;
    expect(statementOfPurpose.body).toMatch(/mile-22 test/);
    expect(statementOfPurpose.body).toMatch(/save/i);
  });
});

describe("VISUALIZATION_PRACTICE", () => {
  it("references the athlete's own Statement of Purpose from Goal & Purpose Setting before visualizing", () => {
    const first = VISUALIZATION_PRACTICE.rehearse[0];
    expect(first.body).toMatch(/Statement of Purpose/);
  });

  it("explains the three imagery types (outcome, process, coping) in Learn it", () => {
    expect(VISUALIZATION_PRACTICE.learn).toMatch(/outcome/i);
    expect(VISUALIZATION_PRACTICE.learn).toMatch(/process/i);
    expect(VISUALIZATION_PRACTICE.learn).toMatch(/coping/i);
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

  it("has an Advanced coping-imagery section, since coping imagery is the taxonomy's own flagged depth addition", () => {
    expect(VISUALIZATION_PRACTICE.advanced?.title).toMatch(/coping imagery/i);
  });
});

describe("THOUGHT_REGULATION_IF_THEN (carry-forward evidence rules)", () => {
  it("cites Gollwitzer & Sheeran d = 0.65 alongside the 2024 bias-corrected d = 0.15, never claiming doubled follow-through", () => {
    expect(THOUGHT_REGULATION_IF_THEN.learn).toMatch(/d = 0\.65/);
    expect(THOUGHT_REGULATION_IF_THEN.learn).toMatch(/d = 0\.15/);
    expect(THOUGHT_REGULATION_IF_THEN.learn).not.toMatch(/roughly doubling follow-through/i);
  });

  it("never places the premortem here -- it lives in Race Preparation only", () => {
    expect(THOUGHT_REGULATION_IF_THEN.learn).not.toMatch(/premortem/i);
    expect(THOUGHT_REGULATION_IF_THEN.rehearse.map((e) => e.body).join(" ")).not.toMatch(/premortem/i);
  });
});

describe("ATTENTION_PRESENT_MOMENT (carry-forward evidence rules)", () => {
  it("softens the Wulf external-focus magnitude and never claims internal cues are worse than no cue", () => {
    expect(ATTENTION_PRESENT_MOMENT.learn).toMatch(/external focus/i);
    expect(ATTENTION_PRESENT_MOMENT.learn).not.toMatch(/internal cues worse than no cue/i);
  });

  it("frames the exercises around directing attention, not relaxation or emptying the mind", () => {
    expect(ATTENTION_PRESENT_MOMENT.normalization).toMatch(/not about emptying your mind/i);
  });
});

describe("RACE_PREPARATION", () => {
  it("writes the premortem as \"what we're calling a premortem\", never implying it is the site's own term", () => {
    const premortemStep = RACE_PREPARATION.rehearse.find((e) => e.title.toLowerCase().includes("premortem"))!;
    expect(premortemStep.title).toMatch(/what we're calling a premortem/i);
  });

  it("reframes pre-race anxiety as readiness rather than something to eliminate", () => {
    expect(RACE_PREPARATION.normalization).toMatch(/readiness/i);
  });
});

describe("RESPONDING_TO_ADVERSITY", () => {
  it("uses the taxonomy's updated language and distinguishes a possible injury signal from performance discomfort", () => {
    expect(RESPONDING_TO_ADVERSITY.guidance).toMatch(/discomfort is information/i);
    expect(RESPONDING_TO_ADVERSITY.guidance).not.toMatch(/discomfort is not a signal to stop/i);
    expect(RESPONDING_TO_ADVERSITY.learn).toMatch(/injury/i);
    expect(RESPONDING_TO_ADVERSITY.learn).toMatch(/never encourages ignoring/i);
  });
});

describe("CONSISTENCY_FOUNDATIONS", () => {
  it("never repeats the 250/365 math or presents it as a target, and never uses the Dip label", () => {
    const allText = [CONSISTENCY_FOUNDATIONS.learn, ...CONSISTENCY_FOUNDATIONS.rehearse.map((e) => e.body)].join(" ");
    expect(allText).not.toMatch(/250/);
    expect(allText).not.toMatch(/365/);
    expect(allText).not.toMatch(/the dip/i);
  });

  it("has a minimum version that doubles as the beginner 3-minute reflection", () => {
    expect(CONSISTENCY_FOUNDATIONS.minimumVersion).toMatch(/3-minute reflection/i);
  });

  it("requires no coach, race, or plan", () => {
    expect(CONSISTENCY_FOUNDATIONS.frequency).toMatch(/no race, plan, or coach required/i);
  });
});

describe("getMentalRoutine / getMentalRoutineForSkill", () => {
  it("resolves every real key", () => {
    expect(getMentalRoutine("goal-purpose-setting")?.name).toBe("Goal Setting & Motivation");
    expect(getMentalRoutine("visualization-practice")?.name).toBe("Visualization & Imagery");
    expect(getMentalRoutine("self-talk-cue-development")?.name).toBe("Self-Talk & Cue Development");
  });

  it("returns null for an unknown key", () => {
    expect(getMentalRoutine("self-talk-training")).toBeNull();
    expect(getMentalRoutineForSkill("not-a-real-skill")).toBeNull();
  });
});

describe("fix 4: naming and ordering consistency", () => {
  it("every routine's display name matches its skill's name exactly -- index, skill pages, assignment picker, and athlete detail all read from the same field", () => {
    for (const routine of MENTAL_ROUTINES) {
      const skill = getMentalSkill(routine.skillKey)!;
      expect(routine.name).toBe(skill.name);
    }
  });

  it("MENTAL_ROUTINES is ordered exactly like MENTAL_SKILLS -- the coach-facing picker and the athlete-facing index never disagree on order again", () => {
    expect(MENTAL_ROUTINES.map((r) => r.skillKey)).toEqual(MENTAL_SKILLS.map((s) => s.key));
  });

  it("no routine's own prose still refers to the old display names", () => {
    for (const routine of MENTAL_ROUTINES) {
      const text = JSON.stringify(routine);
      expect(text).not.toContain("Goal & Purpose Setting");
      expect(text).not.toMatch(/"Visualization Practice"/);
    }
  });
});

describe("fix 1: Reflect stage", () => {
  it("every routine has a non-empty reflectExercise, distinct from the reflection-UI label (reflectPrompt)", () => {
    for (const routine of MENTAL_ROUTINES) {
      expect(routine.reflectExercise.length).toBeGreaterThan(0);
      expect(routine.reflectExercise).not.toBe(routine.reflectPrompt);
    }
  });
});

describe("fix 2: evidence tier labels", () => {
  it("every routine has at least one labeled evidence claim", () => {
    for (const routine of MENTAL_ROUTINES) {
      expect(routine.evidenceClaims.length).toBeGreaterThan(0);
      for (const claim of routine.evidenceClaims) {
        expect(["strong", "promising", "applied_practice", "coaching_philosophy"]).toContain(claim.tier);
        expect(claim.claim.length).toBeGreaterThan(0);
      }
    }
  });

  it("the Visualization 'mind cannot tell the difference' claim is softened and tiered, not stated as an unlabelled fact", () => {
    expect(VISUALIZATION_PRACTICE.normalization).not.toMatch(/cannot tell the difference/i);
    const tieredClaim = VISUALIZATION_PRACTICE.evidenceClaims.find((c) => /overlapping/i.test(c.claim));
    expect(tieredClaim).toBeTruthy();
    expect(tieredClaim?.tier).toBe("coaching_philosophy");
    expect(tieredClaim?.claim).toMatch(/not a claim that imagining something is indistinguishable/i);
  });
});

describe("fix 7: depth labels", () => {
  it("states Introduction + Practical for a routine with no advanced section", () => {
    expect(depthLabel(SELF_TALK_CUE_DEVELOPMENT)).toBe("Introduction + Practical");
  });

  it("states Introduction + Practical + Advanced for a routine with one, in the same wording used on both the card and the detail page", () => {
    expect(depthLabel(VISUALIZATION_PRACTICE)).toBe("Introduction + Practical + Advanced");
    expect(depthLabel(SEGMENT_STRATEGY)).toBe("Introduction + Practical + Advanced");
    expect(depthLabel(RACE_PREPARATION)).toBe("Introduction + Practical + Advanced");
    expect(depthLabel(RESPONDING_TO_ADVERSITY)).toBe("Introduction + Practical + Advanced");
  });
});
