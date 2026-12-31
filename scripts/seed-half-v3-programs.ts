#!/usr/bin/env -S npx tsx
// Seeds the v3 half-marathon seed library (scripts/data/framework-seeds/
// half-v3/) -- 34 files, one per (volume-tier, length) pair across 11
// tiers (canyon-half-40/50, mesa-half-55/65, ridge-half-70/80,
// peak-half-85/95, summit-half-100/110/120).
//
// Mapping decision (reported to Brody before this script was run): each
// volume tier is its own training_programs row (framework_key = the tier
// slug itself, e.g. "canyon-half-40"), NOT a program_volume_variants
// scaling of one shared structure -- verified first that two tiers of the
// same framework at the same length (canyon-half-40-12wk vs
// canyon-half-50-12wk) genuinely diverge in session content from week 5
// onward, not just in goal mileage, so they cannot share one authored
// day structure the way program_volume_variants/program_phase_week_volumes
// assumes. Each LENGTH within a tier becomes its own
// program_duration_variants row under that one training_programs row,
// each with its own independently-authored program_phase_definitions ->
// program_days (exactly the "a phase whose content genuinely differs by
// variant is simply a second, independently-authored phase definition"
// case the schema's own migration header describes) -- no schema change.
// The one real peak-mileage/initial-mileage figure for a tier IS still
// constant across its own lengths, so each tier gets exactly ONE
// program_volume_variants row, shared by every one of its duration
// variants' program_phase_week_volumes rows.
//
// Idempotent by (coach_id, framework_key) via the same partial unique
// index seed-framework-programs.ts relies on. --replace deletes and
// rebuilds a whole tier (all its lengths) in one pass.
//
// Usage:
//   npx tsx scripts/seed-half-v3-programs.ts --coach-email=you@example.com
//   npx tsx scripts/seed-half-v3-programs.ts --coach-email=... --tiers=canyon-half-40,summit-half-120 --replace

import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  buildFrameworkSeed,
  type FrameworkSeedPlan,
  type RawFramework,
} from "@/lib/private-coaching/framework-seed";
import { attachFrameworkStructure, raceBasisFor, type WorksheetEntry } from "@/lib/private-coaching/framework-structure";
import { enrichSeedDaysWithEasyPacePercentages } from "@/lib/private-coaching/easy-pace-seed-enrichment";
import { MILE_METERS } from "@/lib/race-distances";
import { writeLabelingWorksheet } from "./labeling-worksheet";

const DEFAULT_SEED_DIR = path.join(process.cwd(), "scripts/data/framework-seeds/half-v3");
const INSERT_CHUNK = 100;

type Admin = ReturnType<typeof createServiceRoleClient>;

function createServiceRoleClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function arg(name: string): string | null {
  const match = process.argv.find((a) => a.startsWith(`--${name}=`));
  return match ? match.slice(name.length + 3) : null;
}

function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

async function resolveCoachIdByEmail(admin: Admin, email: string): Promise<string> {
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers failed: ${error.message}`);
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match.id;
    if (!data.nextPage) break;
    page = data.nextPage;
  }
  throw new Error(`No user found with email ${email}`);
}

async function insertChunked(admin: Admin, table: string, rows: Record<string, unknown>[], label: string): Promise<void> {
  for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
    const { error } = await admin.from(table).insert(rows.slice(i, i + INSERT_CHUNK));
    if (error) throw new Error(`${table} insert failed (${label}, rows ${i}-${i + INSERT_CHUNK}): ${error.message}`);
  }
}

async function insertChunkedReturningIds(admin: Admin, table: string, rows: Record<string, unknown>[], label: string): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
    const { data, error } = await admin.from(table).insert(rows.slice(i, i + INSERT_CHUNK)).select("id");
    if (error) throw new Error(`${table} insert failed (${label}, rows ${i}-${i + INSERT_CHUNK}): ${error.message}`);
    ids.push(...data.map((r) => r.id as string));
  }
  return ids;
}

const miToM = (mi: number | null | undefined): number | null => (mi == null ? null : Math.round(mi * MILE_METERS));

type TierFile = { weeks: number; raw: RawFramework; plan: FrameworkSeedPlan; worksheetEntries: WorksheetEntry[] };
type Tier = { slug: string; track: string; files: TierFile[] };

function titleCaseSlug(slug: string): string {
  // "canyon-half-40" -> "Canyon Half 40"; "canyon-10k-25" -> "Canyon 10K 25"
  // (the digits-plus-k part gets an uppercase K, same display convention
  // GOAL_DISTANCES/DISTANCE_LABELS already use for "10K" everywhere else,
  // rather than a bare numeric passthrough leaving it "10k").
  return slug
    .split("-")
    .map((part) => {
      if (/^\d+$/.test(part)) return part;
      if (/^\d+k$/i.test(part)) return `${part.slice(0, -1)}K`;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

async function seedTier(admin: Admin, coachId: string, tier: Tier, replace: boolean): Promise<{ seeded: boolean; worksheet: WorksheetEntry[] }> {
  const slug = tier.slug;
  const files = [...tier.files].sort((a, b) => a.weeks - b.weeks);

  const { data: existing, error: existingError } = await admin
    .from("training_programs")
    .select("id")
    .eq("coach_id", coachId)
    .eq("framework_key", slug)
    .maybeSingle();
  if (existingError) throw new Error(`lookup failed (${slug}): ${existingError.message}`);

  if (existing) {
    if (!replace) {
      console.log(`  ${slug}: already seeded (${existing.id}) -- skipped. Pass --replace to rebuild it.`);
      return { seeded: false, worksheet: [] };
    }
    const { error: deleteError } = await admin.from("training_programs").delete().eq("id", existing.id);
    if (deleteError) throw new Error(`delete failed (${slug}): ${deleteError.message}`);
    console.log(`  ${slug}: replaced existing ${existing.id}`);
  }

  // Program-level description fields come from the longest length's own
  // file (most narrative context); the tier's peak/initial mileage is
  // verified identical across every length before being trusted as one
  // shared figure.
  const longest = files[files.length - 1];
  const peakMileages = new Set(files.map((f) => f.plan.volumeVariants[0].peakMileage));
  const initialMileages = new Set(files.map((f) => f.plan.volumeVariants[0].initialMileage));
  if (peakMileages.size !== 1 || initialMileages.size !== 1) {
    throw new Error(`${slug}: peak/initial mileage is not consistent across its own lengths (${[...peakMileages]} / ${[...initialMileages]})`);
  }

  const { data: inserted, error: programError } = await admin
    .from("training_programs")
    .insert({
      coach_id: coachId,
      name: titleCaseSlug(slug),
      description: longest.raw.source_plan_name ?? null,
      framework_key: slug,
      event_distance: longest.plan.program.eventDistance,
      source_reference: longest.plan.program.sourceReference,
      scales_distance_with_mileage: false,
      scales_duration_with_mileage: false,
      initial_mileage_min: longest.plan.program.initialMileageMin,
      initial_mileage_max: longest.plan.program.initialMileageMax,
      peak_mileage_min: longest.plan.program.peakMileageMin,
      peak_mileage_max: longest.plan.program.peakMileageMax,
      typical_goal_times: longest.plan.program.typicalGoalTimes,
      recommended_for: longest.plan.program.recommendedFor,
      glossary_terms: longest.plan.program.glossaryTerms,
    })
    .select("id")
    .single();
  if (programError) throw new Error(`training_programs insert failed (${slug}): ${programError.message}`);
  const programId = inserted.id as string;

  // One volume variant for the whole tier, shared by every length's own
  // phaseWeekVolumes -- the tier's peak/initial mileage doesn't change by
  // length, only the week count and session content do.
  const sourceVolumeVariant = longest.plan.volumeVariants[0];
  const { data: volumeVariant, error: volumeVariantError } = await admin
    .from("program_volume_variants")
    .insert({
      program_id: programId,
      variant_key: sourceVolumeVariant.variantKey,
      name: sourceVolumeVariant.name,
      position: 1,
      peak_mileage: sourceVolumeVariant.peakMileage,
      initial_mileage: sourceVolumeVariant.initialMileage,
      is_default: true,
    })
    .select("id")
    .single();
  if (volumeVariantError) throw new Error(`program_volume_variants insert failed (${slug}): ${volumeVariantError.message}`);
  const volumeVariantId = volumeVariant.id as string;

  let positionCounter = 0;
  let totalDays = 0;
  let totalSteps = 0;
  const worksheet: WorksheetEntry[] = [];
  const lengthSummaries: string[] = [];

  for (const file of files) {
    const plan = file.plan;

    const phaseIdByKey = new Map<string, string>();
    for (const phase of plan.phases) {
      positionCounter += 1;
      const { data, error } = await admin
        .from("program_phase_definitions")
        .insert({
          program_id: programId,
          phase_key: phase.phaseKey,
          name: null,
          position: positionCounter,
          duration_weeks_min: phase.durationWeeksMin,
          duration_weeks_max: phase.durationWeeksMax,
          is_optional: false,
          notes: phase.notes,
        })
        .select("id")
        .single();
      if (error) throw new Error(`program_phase_definitions insert failed (${slug} ${file.weeks}wk ${phase.phaseKey}): ${error.message}`);
      phaseIdByKey.set(phase.phaseKey, data.id as string);
    }

    const { data: durationVariant, error: durationVariantError } = await admin
      .from("program_duration_variants")
      .insert({ program_id: programId, name: plan.durationVariantName, is_default: file.weeks === longest.weeks })
      .select("id")
      .single();
    if (durationVariantError) throw new Error(`program_duration_variants insert failed (${slug} ${file.weeks}wk): ${durationVariantError.message}`);

    const { error: variantPhasesError } = await admin.from("program_variant_phases").insert(
      plan.phases.map((phase) => ({
        variant_id: durationVariant.id,
        phase_definition_id: phaseIdByKey.get(phase.phaseKey),
        position: phase.position,
      })),
    );
    if (variantPhasesError) throw new Error(`program_variant_phases insert failed (${slug} ${file.weeks}wk): ${variantPhasesError.message}`);

    await insertChunked(
      admin,
      "program_phase_weeks",
      plan.phaseWeeks.map((week) => ({
        program_id: programId,
        phase_definition_id: phaseIdByKey.get(week.phaseKey),
        week_number: week.weekNumber,
        label: null,
        notes: week.notes,
        revise_fitness_estimate: week.reviseFitnessEstimate,
        convert_fitness_estimate_to_mp: week.convertFitnessEstimateToMp,
      })),
      `${slug} ${file.weeks}wk`,
    );

    await insertChunked(
      admin,
      "program_phase_week_volumes",
      plan.phaseWeekVolumes.map((volume) => ({
        volume_variant_id: volumeVariantId,
        phase_definition_id: phaseIdByKey.get(volume.phaseKey),
        week_number: volume.weekNumber,
        goal_mileage_label: volume.goalMileageLabel,
        goal_mileage_min: volume.goalMileageMin,
        goal_mileage_max: volume.goalMileageMax,
      })),
      `${slug} ${file.weeks}wk`,
    );

    const dayIds = await insertChunkedReturningIds(
      admin,
      "program_days",
      plan.days.map((day) => ({
        program_id: programId,
        phase_definition_id: phaseIdByKey.get(day.phaseKey),
        week_number: day.weekNumber,
        day_of_week: day.dayOfWeek,
        session_slot: day.sessionSlot,
        day_label: day.dayLabel ?? null,
        notes: day.notes,
        is_optional: day.isOptional,
        alternative_text: day.alternativeText,
        difficulty_label: day.difficultyLabel,
        planned_rpe: day.plannedRpe,
        planned_rpe_max: day.plannedRpeMax,
        is_event_day: day.isEventDay,
        planned_distance_m: miToM(day.distanceMiMin),
        planned_distance_max_m: miToM(day.distanceMiMax),
      })),
      `${slug} ${file.weeks}wk`,
    );
    totalDays += dayIds.length;

    const stepRows: Record<string, unknown>[] = [];
    plan.days.forEach((day, i) => {
      for (const step of day.steps ?? []) {
        stepRows.push({
          program_day_id: dayIds[i],
          step_order: step.stepOrder,
          step_type: step.stepType,
          duration_s: step.durationS,
          duration_max_s: step.durationMaxS,
          distance_m: step.distanceM,
          distance_max_m: step.distanceMaxM,
          target_type: step.targetPacePercentBasis != null ? "pace" : "open",
          target_pace_percent_basis: step.targetPacePercentBasis,
          target_pace_percent_min: step.targetPacePercentMin,
          target_pace_percent_max: step.targetPacePercentMax,
          repetitions: step.repetitions,
          repetitions_max: step.repetitionsMax,
          rest_s: step.restS,
          rest_max_s: step.restMaxS,
          instructions: step.instructions,
        });
      }
    });
    if (stepRows.length) await insertChunked(admin, "program_day_steps", stepRows, `${slug} ${file.weeks}wk`);
    totalSteps += stepRows.length;

    worksheet.push(
      ...file.worksheetEntries.map((w) => ({ ...w, program: `${slug}-${file.weeks}wk` })),
    );
    lengthSummaries.push(`${file.weeks}wk(${plan.days.length}d)`);
  }

  console.log(`  ${slug}: ${programId}  lengths=${lengthSummaries.join(" ")}  totalDays=${totalDays} totalSteps=${totalSteps}`);
  return { seeded: true, worksheet };
}

async function main() {
  const coachEmail = arg("coach-email");
  if (!coachEmail) {
    console.error("Usage: npx tsx scripts/seed-half-v3-programs.ts --coach-email=you@example.com [--dir=half-v4] [--tiers=canyon-half-40,...] [--replace]");
    process.exit(1);
  }
  const replace = flag("replace");
  // --dir points this same mapping (one training_programs row per volume
  // tier, one program_duration_variants row per length) at a different
  // seed-file directory -- e.g. half-v4/ for the Davis-re-tiered bands,
  // without duplicating this whole script. Defaults to half-v3/ so every
  // existing call site keeps its exact old behavior.
  const dirArg = arg("dir");
  const SEED_DIR = dirArg ? path.join(process.cwd(), "scripts/data/framework-seeds", dirArg) : DEFAULT_SEED_DIR;
  const admin = createServiceRoleClient();
  const coachId = await resolveCoachIdByEmail(admin, coachEmail);
  console.log(`Coach ${coachEmail} -> ${coachId}`);

  const files = readdirSync(SEED_DIR).filter((f) => f.endsWith(".json"));
  const tiersBySlug = new Map<string, Tier>();
  for (const filename of files) {
    const raw = JSON.parse(readFileSync(path.join(SEED_DIR, filename), "utf8")) as RawFramework;
    if (raw.variants.length !== 1) throw new Error(`${filename}: expected exactly 1 variant, found ${raw.variants.length}`);
    const slug = raw.variants[0].id;
    const built = buildFrameworkSeed(raw);
    const { plan: structured, worksheet } = attachFrameworkStructure(built, raw);
    const enrichedPlan = { ...structured, days: enrichSeedDaysWithEasyPacePercentages(structured.days, raceBasisFor(raw.distance)) };
    const track = (raw as unknown as { track?: string }).track ?? "unknown";
    const entry: TierFile = {
      weeks: raw.duration_weeks,
      raw,
      plan: enrichedPlan,
      worksheetEntries: worksheet,
    };
    const tier = tiersBySlug.get(slug) ?? { slug, track, files: [] };
    tier.files.push(entry);
    tiersBySlug.set(slug, tier);
  }

  const requestedTiers = arg("tiers");
  const tierSlugs = requestedTiers ? requestedTiers.split(",").map((s) => s.trim()) : [...tiersBySlug.keys()];
  const unknown = tierSlugs.filter((s) => !tiersBySlug.has(s));
  if (unknown.length) throw new Error(`Unknown tier(s): ${unknown.join(", ")}. Known: ${[...tiersBySlug.keys()].join(", ")}`);

  console.log(`Loaded ${files.length} file(s) across ${tiersBySlug.size} tier(s) from ${SEED_DIR}`);

  let seededCount = 0;
  const allWorksheet: WorksheetEntry[] = [];
  for (const slug of tierSlugs) {
    const result = await seedTier(admin, coachId, tiersBySlug.get(slug)!, replace);
    if (result.seeded) seededCount += 1;
    allWorksheet.push(...result.worksheet);
  }

  if (allWorksheet.length) {
    const outPath = writeLabelingWorksheet(allWorksheet);
    console.log(`\n${allWorksheet.length} day(s) across all seeded tiers need Brody's own hand labeling -- written to ${outPath}`);
  }

  console.log(`\nDone. ${seededCount} of ${tierSlugs.length} tier(s) written. Review at /coaching/programs`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
