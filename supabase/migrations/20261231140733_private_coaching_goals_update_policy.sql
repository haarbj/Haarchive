-- Lets a private coach edit (not create, not delete) an athlete's own
-- goal record. goals_select_private_coach (20260825060000) was deliberately
-- read-only -- "a private coach reviewing an athlete's profile/goals/races/
-- injuries doesn't need to edit them on the athlete's behalf; the athlete
-- owns and edits their own onboarding data via Settings, same as today."
-- That held until a real operational need surfaced it: correcting seven
-- athletes' goal records (wrong event distance, one clearly-invented goal
-- time) required a direct, one-off data edit because no coach-facing path
-- existed at all. This closes that gap the same way every other
-- coach-editable private-coaching table already works -- an RLS policy
-- built on coaches_this_athlete(), not a service-role server action --
-- rather than opening a second, inconsistent access pattern for this one
-- table.
--
-- UPDATE only, deliberately: no INSERT (goal creation for an athlete isn't
-- part of this), no DELETE (v1 scope). Additive -- Postgres ORs permissive
-- policies for the same command, so this can only widen what a coach can
-- already do (read), never narrow what an athlete already has for their
-- own goal.
create policy "goals_update_private_coach" on public.goals
  for update to authenticated
  using (public.coaches_this_athlete(user_id))
  with check (public.coaches_this_athlete(user_id));
