#!/usr/bin/env -S npx tsx
// Backfills Davis Table 4.2 percentages (easy-pace-table.ts), including the
// female sub-LT1 adjustment, onto already-assigned scheduled_workouts --
// the seed-time enrichment (easy-pace-seed-enrichment.ts, wired into
// seed-framework-programs.ts) only ever affects FUTURE seeds, never rows
// already materialized onto a real athlete's schedule, and a template has
// no athlete to read a sex from anyway. One-off, not run in CI, same
// manual-invoke convention as every other scripts/*.ts in this directory.
//
// Scope, per the task: future (scheduled_date >= today in America/Phoenix,
// NEVER the database's own UTC current_date), not completed (no row in
// completed_workouts), day_label is one of EASY_TABLE_DAY_LABELS.
//
// RE-DERIVE, not "fill gaps once": this now computes the correct target
// (basis/min/max) for the row's CURRENT phase and the athlete's CURRENT
// sex, and writes it onto the day's "main" step whenever that step's
// stored value differs from the target -- not only when the step has no
// value at all. This is what makes a later sex correction self-heal: an
// athlete whose sex changes from unset to female (or female to unset)
// gets her future easy-type rows re-derived to match, in either
// direction, the next time this script runs, with no separate manual
// step. A non-main step that already carries a percent (never expected
// for these day types, but defensive) is left alone and the row is
// skipped entirely, never silently overwritten.
//
// Dry-run by default -- reports exactly how many rows per athlete WOULD
// change. Pass --apply to actually write. Idempotent: once every row's
// main step already matches its target, a second run changes nothing.
//
// Usage:
//   npx tsx scripts/backfill-easy-pace-percentages.ts                # dry run, all athletes
//   npx tsx scripts/backfill-easy-pace-percentages.ts --apply
//   npx tsx scripts/backfill-easy-pace-percentages.ts --athlete-id=<uuid> [--apply]

import { createClient } from "@supabase/supabase-js";
import { phaseBasisFor, tableEasyPacePercentForDayLabel, isFemaleSex, EASY_TABLE_DAY_LABELS } from "@/lib/private-coaching/easy-pace-table";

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
  target_pace_percent_max: number | null;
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
  const ID_FETCH_CHUNK = 150;
  const completedIds = new Set<string>();
  for (let i = 0; i < ids.length; i += ID_FETCH_CHUNK) {
    const chunk = ids.slice(i, i + ID_FETCH_CHUNK);
    const { data: completions, error: compErr } = await admin.from("completed_workouts").select("scheduled_workout_id").in("scheduled_workout_id", chunk);
    if (compErr) throw new Error(`fetching completions (chunk starting at ${i}): ${compErr.message}`);
    for (const c of completions ?? []) completedIds.add(c.scheduled_workout_id);
  }
  const eligible = candidates.filter((c) => !completedIds.has(c.id));

  // Fetch every existing step for these workouts, chunked -- a single
  // .in() with the full id list blows past PostgREST's ~16KB header limit
  // once there are a few hundred candidates (confirmed in production: a
  // 520-id .in() produced a 20KB request URL and failed outright). That
  // failure was previously swallowed by `steps ?? []`, which silently
  // treated the error as "nobody has any steps" -- exactly the bug that
  // caused a real production run to attempt an INSERT against rows that
  // already had a real main step, colliding on scheduled_workout_steps'
  // own (scheduled_workout_id, step_order) unique constraint. Every query
  // below now throws loudly on error instead of defaulting to empty.
  const STEP_FETCH_CHUNK = 150;
  const stepsByWorkout = new Map<string, StepRow[]>();
  for (let i = 0; i < ids.length; i += STEP_FETCH_CHUNK) {
    const chunk = ids.slice(i, i + STEP_FETCH_CHUNK);
    const { data: steps, error: stepsErr } = await admin
      .from("scheduled_workout_steps")
      .select("id, scheduled_workout_id, step_order, step_type, target_pace_percent_basis, target_pace_percent_min, target_pace_percent_max")
      .in("scheduled_workout_id", chunk)
      .returns<StepRow[]>();
    if (stepsErr) throw new Error(`fetching steps (chunk starting at ${i}): ${stepsErr.message}`);
    for (const s of steps ?? []) {
      const list = stepsByWorkout.get(s.scheduled_workout_id) ?? [];
      list.push(s);
      stepsByWorkout.set(s.scheduled_workout_id, list);
    }
  }

  // Self-reported only (athlete_profiles.sex, set by the athlete via their
  // own Settings page) -- never inferred from a name/email/anything else.
  // Missing entirely (no athlete_profiles row) or 'unspecified' both read
  // as "no value," same as isFemaleSex's own null/undefined handling.
  const athleteIds = [...new Set(eligible.map((c) => c.athlete_id))];
  const sexByAthlete = new Map<string, string | null>();
  for (let i = 0; i < athleteIds.length; i += ID_FETCH_CHUNK) {
    const chunk = athleteIds.slice(i, i + ID_FETCH_CHUNK);
    const { data: profiles, error: sexErr } = await admin.from("athlete_profiles").select("user_id, sex").in("user_id", chunk);
    if (sexErr) throw new Error(`fetching athlete sex (chunk starting at ${i}): ${sexErr.message}`);
    for (const p of profiles ?? []) sexByAthlete.set(p.user_id, p.sex);
  }

  const countsByAthlete = new Map<string, number>();
  const writes: { workoutId: string; mainStepId: string | null; nextOrder: number; basis: string; min: number; max: number | null }[] = [];

  for (const row of eligible) {
    const workoutSteps = stepsByWorkout.get(row.id) ?? [];
    const mainStep = workoutSteps.find((s) => s.step_type === "main");
    const hasPercentOnNonMainStep = workoutSteps.some(
      (s) => s.step_type !== "warmup" && s.step_type !== "cooldown" && s.step_type !== "main" && s.target_pace_percent_basis != null && s.target_pace_percent_min != null,
    );
    // Never expected for these day types (strides/interval sub-steps never
    // carry a percent by design), but if one ever does, that's real
    // structured content this script didn't write -- skip the row
    // entirely rather than guess at it.
    if (hasPercentOnNonMainStep) continue;

    const basis = await resolvePhaseBasis(admin, row.athlete_id, row.scheduled_date);
    const isFemale = isFemaleSex(sexByAthlete.get(row.athlete_id));
    const table = tableEasyPacePercentForDayLabel(row.day_label!, basis, isFemale);
    if (!table) continue; // shouldn't happen given the day_label filter above, but never assume

    // Re-derive and compare against the target -- not just "is something
    // already there." A main step whose stored value already matches the
    // target (the common case on a second run) is a true no-op; one that
    // differs (no value yet, OR a stale value from before a sex
    // correction) gets written.
    const alreadyCorrect =
      mainStep != null &&
      mainStep.target_pace_percent_basis === table.basis &&
      mainStep.target_pace_percent_min === table.min &&
      (mainStep.target_pace_percent_max ?? null) === table.max;
    if (alreadyCorrect) continue;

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

  // Each write runs independently -- a failure on one row (a stale
  // mainStepId, an unexpected constraint) is reported and skipped rather
  // than aborting the whole run and leaving an unknown number of the
  // remaining rows unapplied with no record of where it stopped.
  let applied = 0;
  const failures: { workoutId: string; message: string }[] = [];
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
      if (updErr) {
        failures.push({ workoutId: w.workoutId, message: `update: ${updErr.message}` });
        continue;
      }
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
      if (insErr) {
        failures.push({ workoutId: w.workoutId, message: `insert: ${insErr.message}` });
        continue;
      }
    }
    applied += 1;
  }
  console.log(`Applied ${applied} row(s).`);
  if (failures.length > 0) {
    console.log(`${failures.length} row(s) FAILED -- not applied, no partial/duplicate writes:`);
    for (const f of failures) console.log(`  ${f.workoutId}: ${f.message}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
