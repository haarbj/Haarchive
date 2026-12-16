#!/usr/bin/env -S npx tsx
// Backfills Davis Table 4.2 percentages (easy-pace-table.ts) onto already-
// assigned scheduled_workouts that lack them -- the seed-time enrichment
// (easy-pace-seed-enrichment.ts, wired into seed-framework-programs.ts)
// only ever affects FUTURE seeds, never rows already materialized onto a
// real athlete's schedule. One-off, not run in CI, same manual-invoke
// convention as every other scripts/*.ts in this directory.
//
// Scope, per the task: future (scheduled_date >= today in America/Phoenix,
// NEVER the database's own UTC current_date), not completed (no row in
// completed_workouts), day_label is one of EASY_TABLE_DAY_LABELS, and the
// workout currently has no non-warmup/cooldown step carrying any percent
// at all (never overwrites a real, already-structured prescription).
//
// Dry-run by default -- reports exactly how many rows per athlete WOULD
// change. Pass --apply to actually write. Idempotent: a second run finds
// nothing left to do, since every row it touches now has a real percent.
//
// Usage:
//   npx tsx scripts/backfill-easy-pace-percentages.ts                # dry run, all athletes
//   npx tsx scripts/backfill-easy-pace-percentages.ts --apply
//   npx tsx scripts/backfill-easy-pace-percentages.ts --athlete-id=<uuid> [--apply]

import { createClient } from "@supabase/supabase-js";
import { phaseBasisFor, tableEasyPacePercentForDayLabel, EASY_TABLE_DAY_LABELS } from "@/lib/private-coaching/easy-pace-table";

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

// America/Phoenix never observes DST (fixed UTC-7 year-round), so this is
// a plain, safe timezone conversion -- no DST-transition edge case exists
// for this specific zone, unlike most US zones. Reuses the exact same
// Intl-based approach week.ts's own calendarDateInTimeZone uses, just
// inlined here since this script can't import that file (it transitively
// pulls in "server-only" via other week.ts exports used elsewhere in the
// app, which throws under plain tsx -- same reasoning every other script
// in this directory avoids importing app-layer helpers that chain into
// server-only code).
function todayInPhoenix(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Phoenix", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

type WorkoutRow = {
  id: string;
  athlete_id: string;
  scheduled_date: string;
  day_label: string | null;
};

type StepRow = {
  id: string;
  scheduled_workout_id: string;
  step_order: number;
  step_type: string;
  target_pace_percent_basis: string | null;
  target_pace_percent_min: number | null;
};

type Admin = ReturnType<typeof createServiceRoleClient>;

async function resolvePhaseBasis(admin: Admin, athleteId: string, scheduledDate: string): Promise<ReturnType<typeof phaseBasisFor>> {
  const { data } = await admin
    .from("training_phases")
    .select("phase_type")
    .eq("athlete_id", athleteId)
    .lte("start_date", scheduledDate)
    .gte("end_date", scheduledDate)
    .maybeSingle<{ phase_type: string }>();
  // No covering phase (e.g. an unphased bridge week between two phases) ->
  // phaseBasisFor's own default (5k) applies, same as any other
  // unrecognized phase key -- see that function's own comment on why.
  return phaseBasisFor(data?.phase_type ?? "");
}

async function main() {
  const admin = createServiceRoleClient();
  const apply = flag("apply");
  const onlyAthleteId = arg("athlete-id");
  const today = todayInPhoenix();

  console.log(`Backfill run: ${apply ? "APPLY" : "DRY RUN"} -- future cutoff (America/Phoenix): ${today}${onlyAthleteId ? ` -- athlete ${onlyAthleteId} only` : ""}`);

  let query = admin
    .from("scheduled_workouts")
    .select("id, athlete_id, scheduled_date, day_label")
    .gte("scheduled_date", today)
    .neq("status", "completed")
    .in("day_label", EASY_TABLE_DAY_LABELS as string[]);
  if (onlyAthleteId) query = query.eq("athlete_id", onlyAthleteId);

  const { data: candidates, error } = await query.returns<WorkoutRow[]>();
  if (error) throw new Error(error.message);
  console.log(`Candidate rows (future, not completed, covered day_label): ${candidates?.length ?? 0}`);
  if (!candidates || candidates.length === 0) return;

  // completed_workouts exclusion (defense in depth -- status != 'completed'
  // above already excludes an athlete's OWN logged completion, but a
  // belt-and-suspenders direct check costs nothing and matches the task's
  // own explicit "no completion" wording).
  const ids = candidates.map((c) => c.id);
  const { data: completions } = await admin.from("completed_workouts").select("scheduled_workout_id").in("scheduled_workout_id", ids);
  const completedIds = new Set((completions ?? []).map((c) => c.scheduled_workout_id));
  const eligible = candidates.filter((c) => !completedIds.has(c.id));

  // Fetch every existing step for these workouts in one pass.
  const { data: steps } = await admin
    .from("scheduled_workout_steps")
    .select("id, scheduled_workout_id, step_order, step_type, target_pace_percent_basis, target_pace_percent_min")
    .in("scheduled_workout_id", ids)
    .returns<StepRow[]>();
  const stepsByWorkout = new Map<string, StepRow[]>();
  for (const s of steps ?? []) {
    const list = stepsByWorkout.get(s.scheduled_workout_id) ?? [];
    list.push(s);
    stepsByWorkout.set(s.scheduled_workout_id, list);
  }

  const countsByAthlete = new Map<string, number>();
  const writes: { workoutId: string; mainStepId: string | null; nextOrder: number; basis: string; min: number; max: number | null }[] = [];

  for (const row of eligible) {
    const workoutSteps = stepsByWorkout.get(row.id) ?? [];
    const hasWorkPercent = workoutSteps.some(
      (s) => s.step_type !== "warmup" && s.step_type !== "cooldown" && s.target_pace_percent_basis != null && s.target_pace_percent_min != null,
    );
    if (hasWorkPercent) continue; // already has a real prescription -- never overwritten

    const basis = await resolvePhaseBasis(admin, row.athlete_id, row.scheduled_date);
    const table = tableEasyPacePercentForDayLabel(row.day_label!, basis);
    if (!table) continue; // shouldn't happen given the day_label filter above, but never assume

    const mainStep = workoutSteps.find((s) => s.step_type === "main");
    const nextOrder = workoutSteps.length > 0 ? Math.max(...workoutSteps.map((s) => s.step_order)) + 1 : 1;
    writes.push({ workoutId: row.id, mainStepId: mainStep?.id ?? null, nextOrder, basis: table.basis, min: table.min, max: table.max });
    countsByAthlete.set(row.athlete_id, (countsByAthlete.get(row.athlete_id) ?? 0) + 1);
  }

  console.log(`Rows that would change: ${writes.length}`);
  console.log("Per-athlete counts:");
  for (const [athleteId, count] of countsByAthlete) {
    console.log(`  ${athleteId}: ${count}`);
  }

  if (!apply) {
    console.log("Dry run only -- pass --apply to write.");
    return;
  }

  let applied = 0;
  for (const w of writes) {
    if (w.mainStepId) {
      // target_type must become 'pace' too -- the DB's own
      // scheduled_workout_steps_pace_percent_type_valid constraint
      // requires it whenever a percent basis is set, and an existing main
      // step (Easy + Strides' own easy segment, a Kenyan Progression day)
      // is typically still 'open' until now.
      const { error: updErr } = await admin
        .from("scheduled_workout_steps")
        .update({ target_type: "pace", target_pace_percent_basis: w.basis, target_pace_percent_min: w.min, target_pace_percent_max: w.max })
        .eq("id", w.mainStepId);
      if (updErr) throw new Error(`update step for workout ${w.workoutId}: ${updErr.message}`);
    } else {
      const { error: insErr } = await admin.from("scheduled_workout_steps").insert({
        scheduled_workout_id: w.workoutId,
        step_order: w.nextOrder,
        step_type: "main",
        target_type: "pace",
        target_pace_percent_basis: w.basis,
        target_pace_percent_min: w.min,
        target_pace_percent_max: w.max,
      });
      if (insErr) throw new Error(`insert step for workout ${w.workoutId}: ${insErr.message}`);
    }
    applied += 1;
  }
  console.log(`Applied ${applied} row(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
