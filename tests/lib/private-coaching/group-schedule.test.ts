import { describe, it, expect } from "vitest";

import { buildGroupScheduleSections, totalDrafts, type GroupWorkoutRow } from "@/lib/private-coaching/group-schedule";
import type { TrainingPhase } from "@/lib/private-coaching/training-phases";

function phase(partial: Partial<TrainingPhase> & { id: string; startDate: string; endDate: string }): TrainingPhase {
  return {
    athleteId: "ref-athlete",
    phaseType: "General",
    name: null,
    goalId: null,
    notes: null,
    explainer: null,
    sourceProgramId: null,
    sourceProgramPhaseDefinitionId: null,
    ...partial,
  };
}

function row(partial: Partial<GroupWorkoutRow> & { id: string; athlete_id: string; scheduled_date: string }): GroupWorkoutRow {
  return { published_at: null, day_label: null, ...partial };
}

describe("buildGroupScheduleSections", () => {
  // A 2-week General phase, two athletes, one draft each per day -- the
  // exact shape of the real bug this feature fixes: "publish the whole
  // group's week 1 in one click."
  const referencePhases = [phase({ id: "p1", startDate: "2027-10-04", endDate: "2027-10-17" })];

  it("buckets drafts by day, week, and phase, summed across every athlete", () => {
    const rows: GroupWorkoutRow[] = [
      row({ id: "a1-d1", athlete_id: "athlete-a", scheduled_date: "2027-10-04", day_label: "Kenyan Progression Run" }),
      row({ id: "a2-d1", athlete_id: "athlete-b", scheduled_date: "2027-10-04", day_label: "Kenyan Progression Run" }),
      row({ id: "a1-d2", athlete_id: "athlete-a", scheduled_date: "2027-10-05", day_label: "Easy" }),
    ];
    const sections = buildGroupScheduleSections(referencePhases, rows);
    expect(sections).toHaveLength(1);
    const section = sections[0];
    if (section.kind !== "phase") throw new Error("expected a phase section");

    // Phase-level: all 3 drafts, across 2 distinct athletes.
    expect(totalDrafts(section.draftIdsByAthlete)).toEqual({ count: 3, athletes: 2 });

    // Week-level: same 3 drafts, since week 1 covers both dates.
    const week1 = section.weeks[0];
    expect(week1.positionLabel).toBe("Week 1 of 2");
    expect(totalDrafts(week1.draftIdsByAthlete)).toEqual({ count: 3, athletes: 2 });

    // Day-level: Oct 4 has both athletes (2 drafts), Oct 5 has only athlete-a (1 draft).
    const oct4 = week1.days.find((d) => d.date === "2027-10-04")!;
    const oct5 = week1.days.find((d) => d.date === "2027-10-05")!;
    expect(totalDrafts(oct4.draftIdsByAthlete)).toEqual({ count: 2, athletes: 2 });
    expect(totalDrafts(oct5.draftIdsByAthlete)).toEqual({ count: 1, athletes: 1 });
    expect(oct4.dayLabel).toBe("Kenyan Progression Run");
    expect(oct5.dayLabel).toBe("Easy");
  });

  it("excludes already-published rows from every bucket", () => {
    const rows: GroupWorkoutRow[] = [
      row({ id: "published", athlete_id: "athlete-a", scheduled_date: "2027-10-04", published_at: "2027-01-01T00:00:00Z" }),
      row({ id: "draft", athlete_id: "athlete-b", scheduled_date: "2027-10-04" }),
    ];
    const sections = buildGroupScheduleSections(referencePhases, rows);
    const section = sections[0];
    if (section.kind !== "phase") throw new Error("expected a phase section");
    // Only the still-draft row counts -- the published one is gone from
    // every bucket, exactly like publishWorkouts' own idempotency: a
    // second publish never touches an already-published row.
    expect(totalDrafts(section.draftIdsByAthlete)).toEqual({ count: 1, athletes: 1 });
    expect(section.draftIdsByAthlete["athlete-a"]).toBeUndefined();
    expect(section.draftIdsByAthlete["athlete-b"]).toEqual(["draft"]);
  });

  it("buckets a row into whichever reference phase's date range actually contains it, never a neighboring one", () => {
    const twoPhases = [
      phase({ id: "general", phaseType: "General", startDate: "2027-10-04", endDate: "2027-10-10" }),
      phase({ id: "supportive", phaseType: "Supportive", startDate: "2027-10-11", endDate: "2027-10-17" }),
    ];
    const rows: GroupWorkoutRow[] = [
      row({ id: "in-general", athlete_id: "athlete-a", scheduled_date: "2027-10-04" }),
      row({ id: "in-supportive", athlete_id: "athlete-a", scheduled_date: "2027-10-11" }),
    ];
    const sections = buildGroupScheduleSections(twoPhases, rows);
    const generalSection = sections.find((s) => s.kind === "phase" && s.phase.id === "general");
    const supportiveSection = sections.find((s) => s.kind === "phase" && s.phase.id === "supportive");
    if (generalSection?.kind !== "phase" || supportiveSection?.kind !== "phase") throw new Error("expected phase sections");
    expect(generalSection.draftIdsByAthlete["athlete-a"]).toEqual(["in-general"]);
    expect(supportiveSection.draftIdsByAthlete["athlete-a"]).toEqual(["in-supportive"]);
  });

  it("returns an empty weeks array's worth of days for a phase with no workout rows at all", () => {
    const sections = buildGroupScheduleSections(referencePhases, []);
    const section = sections[0];
    if (section.kind !== "phase") throw new Error("expected a phase section");
    expect(totalDrafts(section.draftIdsByAthlete)).toEqual({ count: 0, athletes: 0 });
    expect(section.weeks[0].days).toHaveLength(7);
    for (const day of section.weeks[0].days) {
      expect(totalDrafts(day.draftIdsByAthlete)).toEqual({ count: 0, athletes: 0 });
    }
  });
});

describe("totalDrafts", () => {
  it("counts total ids and distinct athletes with at least one draft", () => {
    expect(totalDrafts({ a: ["1", "2"], b: ["3"] })).toEqual({ count: 3, athletes: 2 });
    expect(totalDrafts({ a: [], b: ["1"] })).toEqual({ count: 1, athletes: 1 });
    expect(totalDrafts({})).toEqual({ count: 0, athletes: 0 });
  });
});
