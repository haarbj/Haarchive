#!/usr/bin/env -S npx tsx
// Backfills scheduled_workouts.day_label for rows caught by the seed-time
// vs. runtime classification drift (see easy-pace-seed-enrichment.ts's own
// header and framework-seed.ts's SeedDay.dayLabel comment): any day
// easy-pace-seed-enrichment.ts added a bare Table 4.2 percent to -- Very
// Easy, Recovery, Easy, Easy + Strides, Easy LR, Moderate, Strong, Kenyan
// Progression Run -- used to have no day_label persisted anywhere, so
// program-generation.ts fell back to re-deriving one from the NOW-enriched
// steps at every read, which always lands on "Steady State" (short/normal
// days) or "Moderate LR" (long runs), regardless of the day's real type.
// That wrong label is what got written into scheduled_workouts.day_label
// at assignment time -- this script corrects it after the fact.
//
// THIS SCRIPT NEVER TOUCHES A PERCENT. The prescribed pace percentage on
// every affected row was already correct the whole time (it was computed
// from the CORRECT seed-time classification, before enrichment mutated the
// steps) -- only the separately-stored day_label text was ever wrong. See
// backfill-easy-pace-percentages.ts for the (unrelated, already-run)
// percent-side backfill.
//
// HOW THE CORRECT LABEL IS RECOVERED: scheduled_workouts.source_program_day_id
// still points at the ORIGINAL program_days row the workout was assigned
// from (until that program is re-seeded with --replace, which cascades and
// SETS NULL on this column -- see migration 20260925030000's own `on delete
// set null`). That program_days row's own `notes` field is the verbatim,
// never-mutated source prose. Reclassifying from notes + distance alone
// (steps: null) reproduces EXACTLY what easy-pace-seed-enrichment.ts
// computed at seed time, before it added a percent to the steps -- see
// workout-title.ts's own classifyFromSteps: every affected day type here
// has zero ORIGINAL percent-bearing steps (that's the enrichment's own
// precondition, hasAnyWorkPercent(day.steps) === false), so
// classifyFromSteps always falls through to classifyPlainDay(notes,
// distance) for these regardless of whether steps is passed or omitted --
// the exact function the original seed-time classification itself used.
//
// CONSEQUENCE, stated plainly: this script MUST run before any
// --replace re-seed of the frameworks it covers. Once a framework is
// re-seeded, every scheduled_workouts row assigned from its OLD program_days
// loses source_program_day_id (set to null), and this script can no longer
// recover the original prose to disambiguate (most importantly) Very Easy
// from Recovery, which produce an IDENTICAL stored percent and are
// otherwise indistinguishable from the row alone.
//
// Scope, matching backfill-easy-pace-percentages.ts's own conventions:
// future (scheduled_date >= today in America/Phoenix), not completed (status
// != 'completed', plus a belt-and-suspenders completed_workouts check),
// day_label currently "Steady State" or "Moderate LR" (the two drifted
// forms). A row with no source_program_day_id is reported and skipped,
// never guessed at.
//
// Dry-run by default. Pass --apply to write. Idempotent: once a row's
// day_label already matches the reclassified value, a second run changes
// nothing.
//
// Usage:
//   npx tsx scripts/backfill-day-label-drift.ts                # dry run, all athletes
//   npx tsx scripts/backfill-day-label-drift.ts --apply
//   npx tsx scripts/backfill-day-label-drift.ts --athlete-id=<uuid> [--apply]

import { createClient } from "@supabase/supabase-js";
import { classifyWorkoutTitle } from "@/lib/private-coaching/workout-title";
import { MILE_METERS } from "@/lib/race-distances";

function createServiceRoleClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function arg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : undefined;
}
function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

// America/Phoenix never observes DST -- see backfill-easy-pace-percentages.ts's
// own identical comment for why this conversion is safe without a
// DST-transition edge case.
function todayInPhoenix(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Phoenix", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

const DRIFTED_LABELS = ["Steady State", "Moderate LR"] as const;

type WorkoutRow = {
  id: string;
  athlete_id: string;
  scheduled_date: string;
  day_label: string | null;
  source_program_day_id: string | null;
};

type ProgramDayRow = {
  id: string;
  notes: string | null;
  planned_distance_m: number | null;
};

async function main() {
  const admin = createServiceRoleClient();
  const apply = flag("apply");
  const onlyAthleteId = arg("athlete-id");
  const today = todayInPhoenix();

  console.log(`Backfill run: ${apply ? "APPLY" : "DRY RUN"} -- future cutoff (America/Phoenix): ${today}${onlyAthleteId ? ` -- athlete ${onlyAthleteId} only` : ""}`);

  let query = admin
    .from("scheduled_workouts")
    .select("id, athlete_id, scheduled_date, day_label, source_program_day_id")
    .gte("scheduled_date", today)
    .neq("status", "completed")
    .in("day_label", DRIFTED_LABELS as unknown as string[]);
  if (onlyAthleteId) query = query.eq("athlete_id", onlyAthleteId);

  const { data: candidates, error } = await query.returns<WorkoutRow[]>();
  if (error) throw new Error(error.message);
  console.log(`Candidate rows (future, not completed, day_label in [${DRIFTED_LABELS.join(", ")}]): ${candidates?.length ?? 0}`);
  if (!candidates || candidates.length === 0) return;

  const ID_FETCH_CHUNK = 150;

  // Belt-and-suspenders completed_workouts exclusion, same reasoning as
  // backfill-easy-pace-percentages.ts.
  const ids = candidates.map((c) => c.id);
  const completedIds = new Set<string>();
  for (let i = 0; i < ids.length; i += ID_FETCH_CHUNK) {
    const chunk = ids.slice(i, i + ID_FETCH_CHUNK);
    const { data: completions, error: compErr } = await admin.from("completed_workouts").select("scheduled_workout_id").in("scheduled_workout_id", chunk);
    if (compErr) throw new Error(`fetching completions (chunk starting at ${i}): ${compErr.message}`);
    for (const c of completions ?? []) completedIds.add(c.scheduled_workout_id);
  }
  const eligible = candidates.filter((c) => !completedIds.has(c.id));

  const noSource = eligible.filter((c) => c.source_program_day_id == null);
  const withSource = eligible.filter((c) => c.source_program_day_id != null);
  if (noSource.length > 0) {
    console.log(`${noSource.length} eligible row(s) have no source_program_day_id (already re-seeded, or never linked) -- SKIPPED, not guessed at:`);
    for (const r of noSource) console.log(`  ${r.id} (athlete ${r.athlete_id}, ${r.scheduled_date})`);
  }

  const programDayIds = [...new Set(withSource.map((c) => c.source_program_day_id!))];
  const programDayById = new Map<string, ProgramDayRow>();
  for (let i = 0; i < programDayIds.length; i += ID_FETCH_CHUNK) {
    const chunk = programDayIds.slice(i, i + ID_FETCH_CHUNK);
    const { data: days, error: dayErr } = await admin.from("program_days").select("id, notes, planned_distance_m").in("id", chunk).returns<ProgramDayRow[]>();
    if (dayErr) throw new Error(`fetching program_days (chunk starting at ${i}): ${dayErr.message}`);
    for (const d of days ?? []) programDayById.set(d.id, d);
  }

  const countsByAthlete = new Map<string, number>();
  const writes: { workoutId: string; from: string | null; to: string }[] = [];
  const missingProgramDay: string[] = [];

  for (const row of withSource) {
    const programDay = programDayById.get(row.source_program_day_id!);
    if (!programDay) {
      // The program itself was deleted/re-seeded between the candidate
      // query and this lookup, or the id is stale for some other reason --
      // skip rather than guess.
      missingProgramDay.push(row.id);
      continue;
    }
    const distanceMiMin = programDay.planned_distance_m != null ? programDay.planned_distance_m / MILE_METERS : null;
    const reclassified = classifyWorkoutTitle({ notes: programDay.notes, distanceMiMin, steps: null });
    if (reclassified === row.day_label) continue; // already correct -- idempotent no-op

    writes.push({ workoutId: row.id, from: row.day_label, to: reclassified });
    countsByAthlete.set(row.athlete_id, (countsByAthlete.get(row.athlete_id) ?? 0) + 1);
  }

  if (missingProgramDay.length > 0) {
    console.log(`${missingProgramDay.length} row(s) reference a source_program_day_id that no longer resolves -- SKIPPED:`);
    for (const id of missingProgramDay) console.log(`  ${id}`);
  }

  console.log(`Rows that would change: ${writes.length}`);
  console.log("Per-athlete counts:");
  for (const [athleteId, count] of countsByAthlete) {
    console.log(`  ${athleteId}: ${count}`);
  }
  console.log("Relabeling breakdown (from -> to):");
  const breakdown = new Map<string, number>();
  for (const w of writes) {
    const key = `${w.from} -> ${w.to}`;
    breakdown.set(key, (breakdown.get(key) ?? 0) + 1);
  }
  for (const [key, count] of breakdown) console.log(`  ${key}: ${count}`);

  if (!apply) {
    console.log("Dry run only -- pass --apply to write.");
    return;
  }

  let applied = 0;
  const failures: { workoutId: string; message: string }[] = [];
  for (const w of writes) {
    const { error: updErr } = await admin.from("scheduled_workouts").update({ day_label: w.to }).eq("id", w.workoutId);
    if (updErr) {
      failures.push({ workoutId: w.workoutId, message: updErr.message });
      continue;
    }
    applied += 1;
  }
  console.log(`Applied ${applied} row(s).`);
  if (failures.length > 0) {
    console.log(`${failures.length} row(s) FAILED -- not applied:`);
    for (const f of failures) console.log(`  ${f.workoutId}: ${f.message}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
