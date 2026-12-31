import { describe, it, expect } from "vitest";

import {
  getWorkoutGlossaryEntry,
  getGlossaryEntryById,
  resolveGlossaryExample,
  WORKOUT_GLOSSARY,
  GLOSSARY_PHASE_ORDER,
} from "@/lib/private-coaching/workout-glossary";
import type { AthleteMostRecentRace } from "@/lib/private-coaching/pace-reference";

describe("getWorkoutGlossaryEntry", () => {
  it("resolves a bare label with no pace context", () => {
    expect(getWorkoutGlossaryEntry("Kenyan Progression")?.id).toBe("progression-run");
    expect(getWorkoutGlossaryEntry("Strides")?.id).toBe("strides");
    expect(getWorkoutGlossaryEntry("Very Easy")?.id).toBe("easy-running");
  });

  // classifyWorkoutTitle's own real output is "Kenyan Progression Run"
  // (three words) -- the two-word "Kenyan Progression" rule above never
  // actually matched this literal day_label, which is what silently
  // dropped the "Why this workout" section once this label started
  // rendering correctly instead of drifting to "Steady State".
  it("resolves the real three-word Kenyan Progression Run label classifyWorkoutTitle produces", () => {
    expect(getWorkoutGlossaryEntry("Kenyan Progression Run")?.id).toBe("progression-run");
  });

  // These five labels are classifyWorkoutTitle's own real output for day
  // types that already have a glossary entry, just reachable (before this
  // fix) only via a different literal string -- same silent-absence bug
  // as Kenyan Progression Run, for different day types.
  it("resolves every day type whose real label previously had no matching rule", () => {
    expect(getWorkoutGlossaryEntry("Easy LR")?.id).toBe("long-easy");
    expect(getWorkoutGlossaryEntry("Moderate LR")?.id).toBe("long-moderate");
    expect(getWorkoutGlossaryEntry("Cruise Intervals", { basis: "5k", min: 90, max: 92 })?.id).toBe("cruise-intervals");
    expect(getWorkoutGlossaryEntry("Strong", { basis: "5k", min: 82, max: 85 })?.id).toBe("strong-run");
    expect(getWorkoutGlossaryEntry("Quality LR", { basis: "marathon", min: 92, max: 95 })?.id).toBe("long-fast-95");
    expect(getWorkoutGlossaryEntry("Quality LR", { basis: "marathon", min: 88, max: 90 })?.id).toBe("long-fast-90");
  });

  // A 5K-basis Quality LR (a General-phase quality long run, before the
  // marathon-pace conversion) now has its own entry -- long-fast-90/95
  // only ever cover the marathon-basis version. Real template data shows
  // 85% and 90% both landing here, so no percent window is needed, just
  // the basis split.
  it("resolves a 5K-basis Quality LR to its own entry", () => {
    expect(getWorkoutGlossaryEntry("Quality LR", { basis: "5k", min: 85, max: 85 })?.id).toBe("quality-lr-5k");
    expect(getWorkoutGlossaryEntry("Quality LR", { basis: "5k", min: 90, max: 90 })?.id).toBe("quality-lr-5k");
  });

  // A bare "LR"/"Long Run"/"MLR" that happens to carry a 5K basis is NOT
  // a quality long run -- the new rule above is scoped to the literal
  // "quality lr" label only, so these still fall through to their own
  // bare-label entries untouched.
  it("does not let the new 5K-basis Quality LR rule steal a plain long run that happens to carry a 5K basis", () => {
    expect(getWorkoutGlossaryEntry("LR", { basis: "5k", min: 85, max: 85 })?.id).toBe("long-easy");
    expect(getWorkoutGlossaryEntry("Long Run", { basis: "5k", min: 80, max: 80 })?.id).toBe("long-easy");
  });

  // The three new entries this fix adds -- real day types that genuinely
  // had no existing entry to link to.
  it("resolves the three newly-authored entries", () => {
    expect(getWorkoutGlossaryEntry("Easy + Strides")?.id).toBe("easy-plus-strides");
    expect(getWorkoutGlossaryEntry("Moderate")?.id).toBe("moderate-effort");
    expect(getWorkoutGlossaryEntry("MP Progression")?.id).toBe("mp-progression");
  });

  // A bare "Intervals" day at 90% 5K pace now has its own entry, filling
  // the band between intervals-95-5k's 92% floor and nothing below it.
  it("resolves Intervals at 90% 5K pace to its own entry", () => {
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "5k", min: 90, max: 90 })?.id).toBe("intervals-90-5k");
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "5k", min: 90, max: 92 })?.id).toBe("intervals-90-5k");
  });

  // The 86-88% band (sub-threshold aerobic power work, a different
  // stimulus from the 90% band above) now has its own entry too --
  // deliberately updated from an earlier test that asserted this gap was
  // still null, since that gap is the whole point of this fix.
  it("resolves Intervals at 86-88% 5K pace to its own entry, tiling cleanly against the 90% band with no gap or overlap", () => {
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "5k", min: 86, max: 88 })?.id).toBe("intervals-86-88-5k");
    // The shared 88.5 boundary: just below it is still the lower band,
    // just at/above it is the 90% band.
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "5k", min: 88.4, max: 88.4 })?.id).toBe("intervals-86-88-5k");
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "5k", min: 88.5, max: 88.5 })?.id).toBe("intervals-90-5k");
  });

  it("is case-insensitive and tolerates a parenthetical detail", () => {
    expect(getWorkoutGlossaryEntry("STRIDES")?.id).toBe("strides");
    expect(getWorkoutGlossaryEntry("long run")?.id).toBe("long-easy");
    expect(getWorkoutGlossaryEntry("Long Run (trails)")?.id).toBe("long-easy");
  });

  it("resolves the stepwise long fast run by its own label, not the percent-based long-fast rules", () => {
    expect(getWorkoutGlossaryEntry("Stepwise Long Fast Run")?.id).toBe("long-fast-stepwise");
    expect(getWorkoutGlossaryEntry("Stepwise")?.id).toBe("long-fast-stepwise");
  });

  // The whole reason pace context exists: one label, four different
  // sessions across the phase progression.
  it("disambiguates the same Intervals label by pace basis and percentage", () => {
    const at = (basis: "5k" | "marathon", min: number, max: number) =>
      getWorkoutGlossaryEntry("Intervals", { basis, min, max })?.id;

    expect(at("5k", 100, 100)).toBe("intervals-100-5k");
    expect(at("5k", 95, 95)).toBe("intervals-95-5k");
    expect(at("marathon", 110, 110)).toBe("long-repeats-110");
  });

  // The alternating-km shape (classifyFromSteps' own "Cruise Intervals"
  // label -- two reps-bearing legs at different percents, neither
  // carrying a real rest) is a DIFFERENT label from the rest-bearing
  // "Intervals" shape long-repeats-110 above covers, fixed Dec 2026 after
  // being unreachable under the bare "Intervals" label since these rules
  // were first written -- see CRUISE_LABELS' own comment.
  it("resolves the alternating-km (Cruise Intervals) shape by basis and percentage, distinct from bare Intervals", () => {
    const at = (basis: "marathon", min: number, max: number) =>
      getWorkoutGlossaryEntry("Cruise Intervals", { basis, min, max })?.id;

    expect(at("marathon", 105, 105)).toBe("alternating-km-105");
    expect(at("marathon", 100, 100)).toBe("alternating-km-100");
    // A bare "Intervals" label at the same basis/percent matches nothing
    // in this band (long-repeats-110's own floor is 106.5) -- confirming
    // the two shapes are genuinely disjoint, not aliases of each other.
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "marathon", min: 100, max: 100 })).toBeNull();
  });

  it("splits long runs by whether they carry a marathon-pace target", () => {
    expect(getWorkoutGlossaryEntry("LR")?.id).toBe("long-easy");
    expect(getWorkoutGlossaryEntry("LR", { basis: "marathon", min: 90, max: 92 })?.id).toBe("long-fast-90");
    expect(getWorkoutGlossaryEntry("LR", { basis: "marathon", min: 95, max: 95 })?.id).toBe("long-fast-95");
  });

  it("splits steady-state work by basis and percentage", () => {
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "5k", min: 85, max: 85 })?.id).toBe("strong-run");
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "5k", min: 90, max: 92 })?.id).toBe("cruise-intervals");
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "marathon", min: 105, max: 105 })?.id).toBe(
      "fast-continuous-105",
    );
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "marathon", min: 98, max: 100 })?.id).toBe(
      "fast-continuous-100",
    );
  });

  it("uses the midpoint of a percentage range", () => {
    // 93-97 straddles the 5K boundary at 97.5; the midpoint of 95 puts it
    // in the 95% entry rather than the 100% one.
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "5k", min: 93, max: 97 })?.id).toBe("intervals-95-5k");
  });

  it("falls back to the bare-label rule when a pace-conditioned rule cannot match", () => {
    // An Intervals day with no pace percentage at all matches none of the
    // basis-conditioned rules, and there is no bare Intervals rule, so it
    // degrades to no entry rather than guessing a percentage.
    expect(getWorkoutGlossaryEntry("Intervals")).toBeNull();
    // A long run with a 5K-basis target has no long-run rule for that
    // basis, so it falls through to the plain long-easy entry.
    expect(getWorkoutGlossaryEntry("LR", { basis: "5k", min: 85, max: 85 })?.id).toBe("long-easy");
  });

  it("returns null for days with nothing to explain", () => {
    expect(getWorkoutGlossaryEntry(null)).toBeNull();
    expect(getWorkoutGlossaryEntry("")).toBeNull();
    expect(getWorkoutGlossaryEntry("OFF")).toBeNull();
    expect(getWorkoutGlossaryEntry("XT (Bike)")).toBeNull();
    expect(getWorkoutGlossaryEntry("Brody's special secret session")).toBeNull();
  });

  it("flags advanced sessions as coach-assigned", () => {
    expect(getWorkoutGlossaryEntry("Double Threshold")?.coachAssignOnly).toBe(true);
    expect(getWorkoutGlossaryEntry("Depletion")?.coachAssignOnly).toBe(true);
    expect(getWorkoutGlossaryEntry("Hill Sprints")?.coachAssignOnly).toBe(true);
    expect(getWorkoutGlossaryEntry("Strides")?.coachAssignOnly).toBeUndefined();
  });

  // Half-marathon support (Dec 2026): the Supportive/Specific race-pace
  // entries each get a "half" counterpart at the same thresholds as their
  // marathon equivalent, with dedicated HMP-correct copy (not a text
  // substitution on the marathon entry) -- see each new entry's own
  // comment in workout-glossary.ts for why.
  it("resolves half-marathon-basis Supportive/Specific stimuli to their own entries", () => {
    expect(getWorkoutGlossaryEntry("Quality LR", { basis: "half", min: 86, max: 88 })?.id).toBe("long-fast-90-half");
    expect(getWorkoutGlossaryEntry("Quality LR", { basis: "half", min: 88, max: 90 })?.id).toBe("long-fast-90-half");
    // Real data classifies this shape "Cruise Intervals" (no real rest
    // between legs), not bare "Intervals" -- same fix/reasoning as the
    // marathon rules above and 10K's own alternating-km-100-10k.
    expect(getWorkoutGlossaryEntry("Cruise Intervals", { basis: "half", min: 103, max: 107 })?.id).toBe("alternating-km-105-half");
    expect(getWorkoutGlossaryEntry("Cruise Intervals", { basis: "half", min: 95, max: 100 })?.id).toBe("alternating-km-100-half");
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "half", min: 100, max: 100 })?.id).toBe("fast-continuous-100-half");
  });

  it("keeps half-basis entries from leaking into the marathon-basis rules at the same labels/thresholds, and vice versa", () => {
    expect(getWorkoutGlossaryEntry("Quality LR", { basis: "marathon", min: 88, max: 90 })?.id).toBe("long-fast-90");
    expect(getWorkoutGlossaryEntry("Cruise Intervals", { basis: "marathon", min: 103, max: 107 })?.id).toBe("alternating-km-105");
  });

  // 10K support (Dec 2026): unlike half (which keeps marathon's own
  // 105-vs-110 split), the 10K library's own 105% and 110% sessions are
  // the SAME shape -- distance/time reps with a real jog recovery -- so
  // one entry (long-repeats-105-10k) covers both, not two.
  it("resolves 10K-basis Supportive/Specific stimuli to their own entries", () => {
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "10k", min: 105, max: 105 })?.id).toBe("long-repeats-105-10k");
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "10k", min: 110, max: 110 })?.id).toBe("long-repeats-105-10k");
    // Real data (classifyFromSteps' own "float-recovery, no rest" shape)
    // labels this "Cruise Intervals", not "Intervals" -- a bare
    // "Intervals" label would actually fall through CRUISE_LABELS
    // entirely, matching nothing here.
    expect(getWorkoutGlossaryEntry("Cruise Intervals", { basis: "10k", min: 100, max: 100 })?.id).toBe("alternating-km-100-10k");
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "10k", min: 90, max: 90 })?.id).toBe("fast-continuous-95-10k");
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "10k", min: 85, max: 90 })?.id).toBe("fast-continuous-95-10k");
    // The same "Cruise Intervals" label still resolves to the continuous
    // entry, not the alternating one, outside CRUISE_LABELS' own 10K
    // basis -- e.g. a stray/leftover basis value from another program.
    expect(getWorkoutGlossaryEntry("Cruise Intervals", { basis: "5k", min: 90, max: 92 })?.id).toBe("cruise-intervals");
  });

  it("keeps 10K-basis entries from leaking into the marathon/half rules at the same labels/thresholds, and vice versa", () => {
    expect(getWorkoutGlossaryEntry("Intervals", { basis: "marathon", min: 110, max: 110 })?.id).toBe("long-repeats-110");
    expect(getWorkoutGlossaryEntry("Cruise Intervals", { basis: "half", min: 100, max: 100 })?.id).toBe("alternating-km-100-half");
    expect(getWorkoutGlossaryEntry("Steady State", { basis: "marathon", min: 90, max: 90 })?.id).toBe("fast-continuous-100");
  });
});

describe("WORKOUT_GLOSSARY", () => {
  it("has unique ids", () => {
    const ids = WORKOUT_GLOSSARY.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // Every entry has to carry all three pieces, since the workout detail
  // page and the browsable guide both render all of them unconditionally.
  it("gives every entry real content, including a what-it-builds line", () => {
    for (const entry of WORKOUT_GLOSSARY) {
      expect(entry.name.length).toBeGreaterThan(0);
      expect(entry.whatItIs.length).toBeGreaterThan(40);
      expect(entry.howToExecute.length).toBeGreaterThan(40);
      expect(entry.whatItBuilds.length).toBeGreaterThan(40);
      expect(GLOSSARY_PHASE_ORDER).toContain(entry.phase);
    }
  });

  // The two within-session pace-progression entries inventoried for this
  // fix -- anyone adding a third should give it an example too.
  it("gives both progression-type entries a worked example", () => {
    expect(getGlossaryEntryById("progression-run")?.example).toBeDefined();
    expect(getGlossaryEntryById("long-fast-stepwise")?.example).toBeDefined();
  });
});

describe("resolveGlossaryExample", () => {
  const entry = getGlossaryEntryById("progression-run")!;
  const example = entry.example!;

  it("shows the structure and each segment's pace zone by name, with no fabricated numbers, when no race is on file", () => {
    const resolved = resolveGlossaryExample(example, null);
    expect(resolved.hasRace).toBe(false);
    expect(resolved.structure).toBe(example.structure);
    expect(resolved.segments).toEqual([
      { label: "First third", text: "Easy Pace" },
      { label: "Middle third", text: "Steady Pace" },
      { label: "Final third", text: "Tempo Pace" },
    ]);
    // Never a pace-looking string ("X:XX/mi") when there's no race to
    // compute one from.
    for (const segment of resolved.segments) {
      expect(segment.text).not.toMatch(/\d+:\d{2}/);
    }
  });

  it("computes real per-mile splits from the viewing athlete's own race when one is on file", () => {
    const race: AthleteMostRecentRace = {
      id: "r1",
      raceName: "QA Test 10K",
      raceDate: "2026-09-01",
      distanceM: 10000,
      finishTimeS: 2400,
    };
    const resolved = resolveGlossaryExample(example, race);
    expect(resolved.hasRace).toBe(true);
    expect(resolved.segments).toHaveLength(3);
    for (const segment of resolved.segments) {
      expect(segment.text).toMatch(/\d+:\d{2}(–\d+:\d{2})?\/mi \(.+\)/);
    }
    // Each segment should be faster than the one before it -- the whole
    // point of a progression.
    const paceToSeconds = (text: string) => {
      const [min, sec] = text.split(/[–/]/)[0].split(":").map(Number);
      return min * 60 + sec;
    };
    const paces = resolved.segments.map((s) => paceToSeconds(s.text));
    expect(paces[0]).toBeGreaterThan(paces[1]);
    expect(paces[1]).toBeGreaterThan(paces[2]);
  });
});
