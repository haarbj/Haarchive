-- Mental Training v0.2: separates "what was assigned" from "what actually
-- happened," per the taxonomy's Ruling 3 (practice-events migration).
-- Prompt 1's two-table model (assignments + a completion row upserted by
-- assignment_id, overwritten on every repeat) cannot represent a
-- recurring practice's real history: Monday's practice and Thursday's
-- practice were the same completion row, so a missed Thursday looked
-- identical to a completed one once Friday's practice overwrote it
-- again. This migration is additive only -- nothing already built reads
-- a table or column this drops, because nothing is dropped.
--
-- mental_routine_practices is the new source of truth: one row per
-- practice occurrence, never overwritten, never deleted by a later
-- practice. mental_routine_completions stays exactly where it is
-- (same table, same primary key, same unique constraint on
-- assignment_id) but changes ROLE: it is now a derived "latest state"
-- pointer per assignment -- completed_at keeps being written for
-- backward compatibility with anything that still reads it, and
-- last_practiced_at/latest_practice_event_id are the columns new code
-- reads going forward. Still one row per assignment, still an upsert;
-- the practice history itself lives in mental_routine_practices, not
-- here.
--
-- mental_athlete_artifacts holds the athlete-authored content a trackable
-- action saves (a purpose statement, cue words, a segment strategy) --
-- deny-all RLS same as every other mental-training table, and on
-- purpose: "no coach read path for private artifacts" is an
-- authorization-layer rule (every Server Action that reads one checks
-- athlete_id = the caller), but putting it behind deny-all RLS too means
-- a future query written with the wrong client can't leak it even by
-- accident.
--
-- cadence_per_week/coach_note on mental_routine_assignments are the new
-- MVP assignment fields from the taxonomy's Coach experience section
-- (§12): a coach picks a routine, how many times a week, and can leave a
-- short note. Both nullable -- an assignment with no cadence set shows
-- "practiced this week" / "not yet this week" rather than a fraction
-- against a number that was never actually set.

create table public.mental_routine_practices (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.mental_routine_assignments (id) on delete cascade,
  routine_key text not null,
  practiced_at timestamptz not null default now(),
  completion_source text not null check (completion_source in ('button', 'action')),
  duration_seconds int,
  routine_version text,
  used_in_run boolean,
  reflection_text text
);
create index idx_mental_routine_practices_assignment on public.mental_routine_practices (assignment_id, practiced_at desc);

alter table public.mental_routine_practices enable row level security;
revoke all on public.mental_routine_practices from anon, authenticated;

create table public.mental_athlete_artifacts (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  artifact_type text not null check (artifact_type in ('purpose_statement', 'cue_words', 'segment_strategy')),
  content text not null,
  context_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One current purpose statement per athlete (an upsert target); cue_words
-- and segment_strategy deliberately allow more than one row each (a
-- segment strategy names the specific workout or race it prepares for,
-- so a new race gets a new row, not an overwrite of the last one) -- see
-- this migration's own header comment.
create unique index idx_mental_athlete_artifacts_purpose_statement
  on public.mental_athlete_artifacts (athlete_id)
  where artifact_type = 'purpose_statement';
create index idx_mental_athlete_artifacts_athlete_type on public.mental_athlete_artifacts (athlete_id, artifact_type, created_at desc);

alter table public.mental_athlete_artifacts enable row level security;
revoke all on public.mental_athlete_artifacts from anon, authenticated;

alter table public.mental_routine_assignments
  add column cadence_per_week int check (cadence_per_week > 0),
  add column coach_note text;

alter table public.mental_routine_completions
  add column latest_practice_event_id uuid references public.mental_routine_practices (id) on delete set null,
  add column last_practiced_at timestamptz;
create index idx_mental_routine_completions_latest_practice on public.mental_routine_completions (latest_practice_event_id);
