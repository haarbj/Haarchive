import { describe, it, expect } from "vitest";

import {
  buildGroupScheduleSections,
  buildMemberSignatures,
  computeMemberAlignment,
  pickReferenceAthleteId,
  totalDrafts,
  type GroupWorkoutRow,
} from "@/lib/private-coaching/group-schedule";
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
  return { published_at: null, day_label: null, session_slot: null, ...partial };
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

describe("buildMemberSignatures + computeMemberAlignment", () => {
  // Two weeks, Oct 4 - Oct 17, one row per day -- the reference's own
  // full calendar used across every scenario below.
  const refDates = Array.from({ length: 14 }, (_, i) => {
    const d = new Date("2027-10-04T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
  const refPhase = (athleteId: string, overrides: Partial<TrainingPhase> = {}) =>
    phase({ id: `${athleteId}-p1`, athleteId, startDate: "2027-10-04", endDate: "2027-10-17", ...overrides });

  function rowsFor(athleteId: string, dates: string[], overrides: Partial<GroupWorkoutRow> = {}): GroupWorkoutRow[] {
    return dates.map((d) => row({ id: `${athleteId}-${d}`, athlete_id: athleteId, scheduled_date: d, ...overrides }));
  }

  function align(
    phasesByAthlete: Record<string, TrainingPhase[]>,
    rows: GroupWorkoutRow[],
    referenceAthleteId = "ref",
  ) {
    const athleteIds = Object.keys(phasesByAthlete);
    const signatures = buildMemberSignatures(athleteIds, phasesByAthlete, rows);
    return computeMemberAlignment(referenceAthleteId, signatures);
  }

  it("treats a member with identical dates and phase boundaries as aligned", () => {
    const rows = [...rowsFor("ref", refDates), ...rowsFor("a", refDates)];
    const result = align({ ref: [refPhase("ref")], a: [refPhase("a")] }, rows);
    expect(result.find((r) => r.athleteId === "a")).toEqual({ athleteId: "a", aligned: true, phaseLabelMismatch: false });
  });

  it("flags a member whose whole schedule is shifted by one week", () => {
    const shifted = refDates.map((d) => {
      const dt = new Date(`${d}T00:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() + 7);
      return dt.toISOString().slice(0, 10);
    });
    const rows = [...rowsFor("ref", refDates), ...rowsFor("b", shifted)];
    const result = align(
      { ref: [refPhase("ref")], b: [refPhase("b", { startDate: "2027-10-11", endDate: "2027-10-24" })] },
      rows,
    );
    const b = result.find((r) => r.athleteId === "b");
    expect(b?.aligned).toBe(false);
    if (b?.aligned !== false) throw new Error("expected divergence");
    expect(b.reasons).toEqual(["Phase boundaries differ from the reference schedule.", "Schedule is shifted 7 days later than the reference schedule."]);
  });

  it("flags a member missing an entire week the reference has", () => {
    const rows = [...rowsFor("ref", refDates), ...rowsFor("c", refDates.slice(0, 7))];
    const result = align({ ref: [refPhase("ref")], c: [refPhase("c")] }, rows);
    const c = result.find((r) => r.athleteId === "c");
    expect(c?.aligned).toBe(false);
    if (c?.aligned !== false) throw new Error("expected divergence");
    expect(c.reasons).toEqual(["Missing 7 workout days that the reference schedule has."]);
  });

  it("flags a member with an extra workout day beyond the reference schedule", () => {
    const rows = [...rowsFor("ref", refDates), ...rowsFor("d", [...refDates, "2027-10-18"])];
    const result = align({ ref: [refPhase("ref")], d: [refPhase("d")] }, rows);
    const d = result.find((r) => r.athleteId === "d");
    expect(d?.aligned).toBe(false);
    if (d?.aligned !== false) throw new Error("expected divergence");
    expect(d.reasons).toEqual(["Has 1 extra workout day beyond the reference schedule."]);
  });

  it("flags a member whose own phase boundaries differ even when dates still match", () => {
    // "e" is on a shorter phase than the reference but, for this test,
    // still has the reference's exact full set of workout dates -- the
    // point is to isolate the boundary-mismatch reason from any date
    // divergence, since they're independent checks.
    const rows = [...rowsFor("ref", refDates), ...rowsFor("e", refDates)];
    const result = align({ ref: [refPhase("ref")], e: [refPhase("e", { endDate: "2027-10-10" })] }, rows);
    const e = result.find((r) => r.athleteId === "e");
    expect(e?.aligned).toBe(false);
    if (e?.aligned !== false) throw new Error("expected divergence");
    expect(e.reasons).toEqual(["Phase boundaries differ from the reference schedule."]);
  });

  it("flags a member with no training phase assigned at all", () => {
    const rows = [...rowsFor("ref", refDates)];
    const result = align({ ref: [refPhase("ref")], f: [] }, rows);
    expect(result.find((r) => r.athleteId === "f")).toEqual({
      athleteId: "f",
      aligned: false,
      reasons: ["No training phase assigned yet."],
    });
  });

  it("treats an empty reference (a phase with zero workout rows) as a baseline -- no dates on either side is still aligned", () => {
    const result = align({ ref: [refPhase("ref")], g: [refPhase("g")] }, []);
    expect(result.find((r) => r.athleteId === "g")).toEqual({ athleteId: "g", aligned: true, phaseLabelMismatch: false });
  });

  it("flags a member with real workouts against an empty reference as 'extra', not silently aligned", () => {
    const rows = rowsFor("h", refDates);
    const result = align({ ref: [refPhase("ref")], h: [refPhase("h")] }, rows);
    const h = result.find((r) => r.athleteId === "h");
    expect(h?.aligned).toBe(false);
    if (h?.aligned !== false) throw new Error("expected divergence");
    expect(h.reasons).toEqual(["Has 14 extra workout days beyond the reference schedule."]);
  });

  it("does not flag mixed draft/published status on otherwise identical dates", () => {
    const rows = [
      ...rowsFor("ref", refDates),
      ...rowsFor("i", refDates.slice(0, 7), { published_at: "2027-01-01T00:00:00Z" }),
      ...rowsFor("i", refDates.slice(7), {}),
    ];
    const result = align({ ref: [refPhase("ref")], i: [refPhase("i")] }, rows);
    expect(result.find((r) => r.athleteId === "i")).toEqual({ athleteId: "i", aligned: true, phaseLabelMismatch: false });
  });

  it("does not flag content-only differences like day_label", () => {
    const rows = [
      ...rowsFor("ref", refDates, { day_label: "Easy" }),
      ...rowsFor("j", refDates, { day_label: "Kenyan Progression Run" }),
    ];
    const result = align({ ref: [refPhase("ref")], j: [refPhase("j")] }, rows);
    expect(result.find((r) => r.athleteId === "j")).toEqual({ athleteId: "j", aligned: true, phaseLabelMismatch: false });
  });

  it("surfaces a phase label mismatch as a non-blocking note, not a divergence exclusion, when dates and boundaries still match", () => {
    const rows = [...rowsFor("ref", refDates), ...rowsFor("k", refDates)];
    const result = align(
      { ref: [refPhase("ref", { phaseType: "Base" })], k: [refPhase("k", { phaseType: "Build", name: "Different program" })] },
      rows,
    );
    expect(result.find((r) => r.athleteId === "k")).toEqual({ athleteId: "k", aligned: true, phaseLabelMismatch: true });
  });

  it("picks a reference with a schedule rather than an unassigned first member", () => {
    const athleteId = pickReferenceAthleteId(["unassigned", "ref"], { unassigned: [], ref: [refPhase("ref")] });
    expect(athleteId).toBe("ref");
  });

  it("returns null when no member has any phase at all", () => {
    expect(pickReferenceAthleteId(["unassigned"], { unassigned: [] })).toBeNull();
  });
});

describe("totalDrafts", () => {
  it("counts total ids and distinct athletes with at least one draft", () => {
    expect(totalDrafts({ a: ["1", "2"], b: ["3"] })).toEqual({ count: 3, athletes: 2 });
    expect(totalDrafts({ a: [], b: ["1"] })).toEqual({ count: 1, athletes: 1 });
    expect(totalDrafts({})).toEqual({ count: 0, athletes: 0 });
  });
});
