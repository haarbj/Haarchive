#!/usr/bin/env -S npx tsx
// ONE-OFF script, not a general tool: applies the 32 secondary-recovery
// day_label corrections found by the read-only investigation (see this
// session's _scratch-identify-framework.ts / _scratch-recover-32.ts,
// not committed -- these 32 rows have no source_program_day_id AND no
// training_phases provenance, so the ordinary backfill-day-label-drift.ts
// cannot recover them). Each row's correct label was independently derived
// by (1) matching the athlete's training_week_plans weekly-mileage
// sequence against every framework's own published goal-mileage table --
// every one of the 6 athletes produced a unique, exact match, runner-up
// scoring 0 -- then (2) reconstructing the exact source program day via
// (phase_type + phase-relative week + day-of-week [+ session_slot for an
// AM/PM double-session day]) against that framework's real pre-enrichment
// seed data, and reclassifying with classifyWorkoutTitle exactly as
// easy-pace-seed-enrichment.ts does at seed time.
//
// Hardcoded, not parameterized: this exact list of 32 ids is the entire
// scope. Never touches a percent -- only day_label text. Dry-run by
// default; verifies each row's CURRENT day_label still matches what the
// investigation recorded before writing anything, and aborts loudly if any
// row has drifted from that expected state. Pass --apply to write.
import { createClient } from "@supabase/supabase-js";

function createServiceRoleClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

type Row = { id: string; athlete: string; expectedCurrent: string; recovered: string };

const ROWS: Row[] = [
  // catherine.h.hutton (Canyon-40)
  { id: "e7b04893-655f-46ac-9a70-51dcc4f580b4", athlete: "catherine.h.hutton", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "bd77626c-d097-4c68-bd9a-997c4781fdea", athlete: "catherine.h.hutton", expectedCurrent: "Steady State", recovered: "Easy LR" },
  { id: "878c8342-3620-4fab-a1d8-87fecf9d7867", athlete: "catherine.h.hutton", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "b4191947-c795-40e8-b385-d270fdd1817e", athlete: "catherine.h.hutton", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "4ac21092-3da0-4f4e-9f1a-2503e0ae8712", athlete: "catherine.h.hutton", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "52d72554-2a95-4e52-8b10-3f02cc0ea6b7", athlete: "catherine.h.hutton", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "c3d27b6c-27e2-44b7-a597-9c266c50cf2b", athlete: "catherine.h.hutton", expectedCurrent: "Steady State", recovered: "Steady State" },
  // Kaleab Azezew (Canyon-40)
  { id: "a32a24d9-6617-4975-b269-8598954bd496", athlete: "Kaleab Azezew", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "9510c716-4767-4344-ba2a-b9baf6472442", athlete: "Kaleab Azezew", expectedCurrent: "Steady State", recovered: "Easy LR" },
  { id: "8d532c45-a13d-4e42-bb87-51fba837940a", athlete: "Kaleab Azezew", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "83d5bc1d-d7f8-440b-a44d-b4c7c19450e0", athlete: "Kaleab Azezew", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "34d364cd-32e4-48f1-8ea9-cd897e0e866f", athlete: "Kaleab Azezew", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "7c415df9-e55d-4d36-b31d-e9affc46897c", athlete: "Kaleab Azezew", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "3a825efb-7082-4309-90c6-804e0f0e3973", athlete: "Kaleab Azezew", expectedCurrent: "Steady State", recovered: "Steady State" },
  // Chloe Whalen (Ridge-70)
  { id: "e7c73ae2-2873-4f18-9dac-a7d524510688", athlete: "Chloe Whalen", expectedCurrent: "Steady State", recovered: "Quality LR" },
  { id: "5de035f4-f72e-45bb-a255-076d44199284", athlete: "Chloe Whalen", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "888173f0-d3d0-418b-a3cf-ee1f4da02237", athlete: "Chloe Whalen", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "71cb28ab-f0da-4a17-97f7-8cfa46f3158c", athlete: "Chloe Whalen", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "fb65ef3f-bef9-4a1f-a6ed-c2546d2179d9", athlete: "Chloe Whalen", expectedCurrent: "Steady State", recovered: "Steady State" },
  // Brady Eagar (Peak-95)
  { id: "7a378472-8d06-4b44-a351-2ea4ba321caa", athlete: "Brady Eagar", expectedCurrent: "Steady State", recovered: "Steady State" },
  // Max Zangan (Mesa-55)
  { id: "8a226921-f14d-4fc8-a25d-2aa89ff942f6", athlete: "Max Zangan", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "35241522-033c-4a0c-ae81-afa694f51b76", athlete: "Max Zangan", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "830cbdee-d65c-4cd4-976f-06c5e0f3c4d4", athlete: "Max Zangan", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "0fc91c6a-0b5a-4f0d-be3c-dae64357d227", athlete: "Max Zangan", expectedCurrent: "Steady State", recovered: "Quality LR" },
  { id: "5dd3b274-640f-4ab9-8ab2-5ed5cd0f7a48", athlete: "Max Zangan", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "dc1be61f-caf8-4bf4-b68f-ba14e4672c33", athlete: "Max Zangan", expectedCurrent: "Steady State", recovered: "Steady State" },
  // Brody Haar (Peak-85, + an earlier recovery-program phase)
  { id: "72ea76bf-8ddd-45ed-a987-ed51a1874074", athlete: "Brody Haar", expectedCurrent: "Steady State", recovered: "Easy + Strides" },
  { id: "055e0898-c73d-4fcc-ac49-8b8e4e7d0456", athlete: "Brody Haar", expectedCurrent: "Steady State", recovered: "Steady State" },
  { id: "c7f716b1-b226-4ec4-9f53-01375046db27", athlete: "Brody Haar", expectedCurrent: "Moderate LR", recovered: "Moderate LR" },
  { id: "bfc466d8-e80c-4965-9ea8-c6e7bf23ab58", athlete: "Brody Haar", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "d6449e77-2901-48ef-af1c-f68b748ee905", athlete: "Brody Haar", expectedCurrent: "Moderate LR", recovered: "Easy LR" },
  { id: "b2758723-6431-468b-a40c-0b700bf6ec4b", athlete: "Brody Haar", expectedCurrent: "Steady State", recovered: "Steady State" },
];

async function main() {
  const admin = createServiceRoleClient();
  const apply = flag("apply");
  console.log(`Run: ${apply ? "APPLY" : "DRY RUN"} -- ${ROWS.length} hardcoded row(s) in scope`);

  const ids = ROWS.map((r) => r.id);
  type CurrentRow = { id: string; day_label: string | null; scheduled_date: string; status: string };
  const { data: current, error } = await admin
    .from("scheduled_workouts")
    .select("id, day_label, scheduled_date, status")
    .in("id", ids)
    .returns<CurrentRow[]>();
  if (error) throw new Error(error.message);
  const byId = new Map((current ?? []).map((r) => [r.id, r]));

  const mismatches: string[] = [];
  const missing: string[] = [];
  for (const row of ROWS) {
    const dbRow = byId.get(row.id);
    if (!dbRow) {
      missing.push(row.id);
      continue;
    }
    if (dbRow.status === "completed") {
      mismatches.push(`${row.id} (${row.athlete}): now marked completed -- was future/uncompleted at investigation time`);
      continue;
    }
    if (dbRow.day_label !== row.expectedCurrent) {
      mismatches.push(`${row.id} (${row.athlete}): expected current label "${row.expectedCurrent}", DB now has "${dbRow.day_label}"`);
    }
  }
  if (missing.length > 0) {
    console.log(`ABORT: ${missing.length} row id(s) no longer exist: ${missing.join(", ")}`);
    return;
  }
  if (mismatches.length > 0) {
    console.log(`ABORT: ${mismatches.length} row(s) no longer match the investigated state -- not applying anything:`);
    for (const m of mismatches) console.log(`  ${m}`);
    return;
  }
  console.log("All 32 rows match the investigated state exactly.");

  const toWrite = ROWS.filter((r) => r.recovered !== r.expectedCurrent);
  const noOps = ROWS.filter((r) => r.recovered === r.expectedCurrent);

  const countsByAthlete = new Map<string, { write: number; noop: number }>();
  for (const r of ROWS) {
    const c = countsByAthlete.get(r.athlete) ?? { write: 0, noop: 0 };
    if (r.recovered === r.expectedCurrent) c.noop += 1;
    else c.write += 1;
    countsByAthlete.set(r.athlete, c);
  }
  console.log(`Rows that would change (write): ${toWrite.length}`);
  console.log(`Rows already correct (no-op, not written): ${noOps.length}`);
  console.log("Per-athlete (written / no-op):");
  for (const [athlete, c] of countsByAthlete) console.log(`  ${athlete}: ${c.write} / ${c.noop}`);

  if (!apply) {
    console.log("Dry run only -- pass --apply to write.");
    return;
  }

  let applied = 0;
  const failures: { id: string; message: string }[] = [];
  for (const row of toWrite) {
    const { error: updErr } = await admin.from("scheduled_workouts").update({ day_label: row.recovered }).eq("id", row.id);
    if (updErr) {
      failures.push({ id: row.id, message: updErr.message });
      continue;
    }
    applied += 1;
  }
  console.log(`Applied ${applied} row(s).`);
  if (failures.length > 0) {
    console.log(`${failures.length} row(s) FAILED:`);
    for (const f of failures) console.log(`  ${f.id}: ${f.message}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
