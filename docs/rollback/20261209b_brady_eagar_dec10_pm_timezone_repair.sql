-- Follow-up to 20261209_brady_eagar_pm_session_repair.sql.
--
-- The original repair classified future-vs-past missing PM sessions using
-- the database server's UTC current_date (2026-12-10 at the time it ran),
-- which put 2026-12-10 in the "past" bucket and left it unrepaired. But
-- Brody/Brady are in America/Phoenix, where it was still 2026-12-09 at
-- that moment -- so 2026-12-10 was still a future session for the athlete,
-- not history. Future/past cutoffs for athlete schedules must use the
-- athlete's local (America/Phoenix) date, not the database's UTC
-- current_date, to avoid this exact one-day misclassification.
--
-- 2026-12-09 itself was checked and is NOT a double-session day for Brady
-- (program_days week 1 day_of_week=3 has only a single, session_slot-null
-- row) -- nothing to repair there. 2026-12-10 (program_days week 1
-- day_of_week=4, Supportive phase) is the one PM session that moved
-- buckets and was missed. Verified zero existing scheduled_workouts row
-- for this program_day before inserting (idempotent by construction, like
-- the original repair).

begin;

insert into scheduled_workouts (
  athlete_id, coach_id, scheduled_date, day_label, session_slot,
  planned_distance_m, planned_distance_max_m, planned_duration_s, planned_duration_max_s,
  planned_pace_s_per_mi, planned_pace_max_s_per_mi, pace_reference,
  pace_percent_basis, pace_percent_min, pace_percent_max,
  planned_hr_bpm, planned_hr_max_bpm, planned_rpe, planned_rpe_max,
  notes_from_coach, status, published_at, source_program_day_id,
  is_optional, alternative_text
)
select
  '37669794-c073-4cd5-9f02-89e180d60df2', '44bd11c7-a5c5-4df9-bd82-a1c07b537d6f',
  '2026-12-10'::date, pgd.day_label, pgd.session_slot,
  pgd.planned_distance_m, pgd.planned_distance_max_m, pgd.planned_duration_s, pgd.planned_duration_max_s,
  pgd.planned_pace_s_per_mi, pgd.planned_pace_max_s_per_mi, pgd.pace_reference,
  pgd.pace_percent_basis, pgd.pace_percent_min, pgd.pace_percent_max,
  pgd.planned_hr_bpm, pgd.planned_hr_max_bpm, pgd.planned_rpe, pgd.planned_rpe_max,
  pgd.notes, 'scheduled', null, pgd.id,
  coalesce(pgd.is_optional, false), pgd.alternative_text
from program_days pgd
where pgd.id = '076eaa4a-7254-45b5-9bfa-cdc28eb9d9cd'
  and not exists (
    select 1 from scheduled_workouts sw2
    where sw2.athlete_id = '37669794-c073-4cd5-9f02-89e180d60df2'
      and sw2.source_program_day_id = pgd.id
  );

insert into scheduled_workout_steps (
  scheduled_workout_id, step_order, step_type, duration_s, duration_max_s,
  distance_m, distance_max_m, target_type, target_min, target_max, target_unit,
  target_pace_reference, target_pace_percent_basis, target_pace_percent_min, target_pace_percent_max,
  repetitions, repetitions_max, rest_s, rest_max_s, instructions
)
select sw.id, s.step_order, s.step_type, s.duration_s, s.duration_max_s,
  s.distance_m, s.distance_max_m, s.target_type, s.target_min, s.target_max, s.target_unit,
  s.target_pace_reference, s.target_pace_percent_basis, s.target_pace_percent_min, s.target_pace_percent_max,
  s.repetitions, s.repetitions_max, s.rest_s, s.rest_max_s, s.instructions
from scheduled_workouts sw
join program_day_steps s on s.program_day_id = sw.source_program_day_id
where sw.athlete_id = '37669794-c073-4cd5-9f02-89e180d60df2'
  and sw.source_program_day_id = '076eaa4a-7254-45b5-9bfa-cdc28eb9d9cd';

insert into scheduled_workout_extras (
  scheduled_workout_id, extra_order, kind, overview, count, distance_m, duration_s, items
)
select sw.id, e.extra_order, e.kind, e.overview, e.count, e.distance_m, e.duration_s, e.items
from scheduled_workouts sw
join program_day_extras e on e.program_day_id = sw.source_program_day_id
where sw.athlete_id = '37669794-c073-4cd5-9f02-89e180d60df2'
  and sw.source_program_day_id = '076eaa4a-7254-45b5-9bfa-cdc28eb9d9cd';

commit;
