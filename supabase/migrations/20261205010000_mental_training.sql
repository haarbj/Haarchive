-- Mental Training: a coach can assign a mental-training routine (Goal &
-- Purpose Setting, Visualization Practice, and more to come) to an
-- athlete on a specific day; the athlete marks it complete in its own
-- /mental-training tab, a sibling to the coaching tab, open to any
-- signed-in account. Routine content itself (name, frequency, exercise
-- steps, guidance) is typed TS data in src/lib/mental-training/
-- routines.ts, not a table -- same reasoning as strength-routines.ts
-- (see that file's own header comment): hand-authored, structured
-- content, not free-form rows. routine_key below is a plain text key
-- matched against that file's own union type, not a foreign key, for the
-- same reason scheduled_workout_extras.kind isn't a foreign key either.
--
-- Two brand-new tables, both deny-all RLS and zero grants to
-- anon/authenticated -- every read and write goes through a service-role
-- Server Action, exactly mirroring club_intake_cycles/club_intake_submissions'
-- own precedent (20261026210000_club_intake.sql).
--
-- coach_id is nullable on assignments: an athlete can open the tab and run
-- a routine with no coach assignment at all (the "any signed-in account"
-- requirement), in which case completing it auto-creates a self-assignment
-- row (coach_id null) first -- see mental-training/actions.ts. A coach
-- assignment (coach_id set) is Prompt 2's UI; this migration only adds the
-- schema both flows share.
--
-- One completion row per assignment (the `unique` on assignment_id makes
-- "mark complete" an upsert) -- not a boolean column on the assignment
-- table, so a coach's assignment and an athlete's completion stay two
-- separate, separately-written events, matching how scheduled_workouts/
-- completed_workouts already separate "what the coach assigned" from
-- "what the athlete did." No score, no streak column -- completion
-- marking stays lightweight by design (see the build prompt).

create table public.mental_routine_assignments (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid references public.profiles (id) on delete set null,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  routine_key text not null,
  scheduled_date date not null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_mental_routine_assignments_athlete on public.mental_routine_assignments (athlete_id, routine_key, scheduled_date);
create index idx_mental_routine_assignments_coach on public.mental_routine_assignments (coach_id);

create table public.mental_routine_completions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.mental_routine_assignments (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  completed_at timestamptz not null default now()
);
create index idx_mental_routine_completions_athlete on public.mental_routine_completions (athlete_id);

alter table public.mental_routine_assignments enable row level security;
alter table public.mental_routine_completions enable row level security;

-- Deny-all: zero policies for anon/authenticated on both tables, and the
-- revokes below make that airtight even before PostgREST's schema cache
-- would otherwise expose them -- every read and write goes through a
-- service-role Server Action (mental-training/actions.ts).
revoke all on public.mental_routine_assignments from anon, authenticated;
revoke all on public.mental_routine_completions from anon, authenticated;
