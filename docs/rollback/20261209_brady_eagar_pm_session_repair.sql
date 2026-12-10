begin;

create temp table brady_repair_pm (pm_program_day_id uuid, scheduled_date date) on commit drop;
insert into brady_repair_pm values ('dc5ae4d3-88ae-401b-a4ab-7f68a3e30ff1'::uuid,'2026-12-13'::date),('ec6d6600-3ea4-4055-a91b-4506eff10d77'::uuid,'2026-12-14'::date),('ecfd773b-e236-4c80-a1c7-81d16168a75b'::uuid,'2026-12-17'::date),('46012274-2f49-49af-b39f-36b0e652b4e0'::uuid,'2026-12-18'::date),('05db66e1-5365-4d7a-b08a-d2cfa76c3b5a'::uuid,'2026-12-21'::date),('e739fe50-d105-4445-96c8-5010bace4bb8'::uuid,'2026-12-22'::date),('be8cc8b5-0928-45e8-9a87-d827e2dce6de'::uuid,'2026-12-23'::date),('55cb0c24-c0a9-4f34-8b35-3e6de0d26d4a'::uuid,'2026-12-24'::date),('49da7d91-6abf-4405-853d-cc25dcd99e4e'::uuid,'2026-12-25'::date),('f4e0df92-c3d9-4532-a1ec-2faea50f9cb2'::uuid,'2026-12-27'::date),('ca89d67c-fb2c-4717-bef2-ab67cf6a56a1'::uuid,'2026-12-28'::date),('919d843c-a814-4c03-a2d3-50801940d17b'::uuid,'2026-12-29'::date),('01bee13e-9985-46fd-9534-b2f21ed4a7b9'::uuid,'2026-12-30'::date),('03b4ac48-9d95-4b15-a630-f446af5450c7'::uuid,'2027-01-01'::date),('6118117e-b506-4156-99c5-c942790c40a3'::uuid,'2027-01-03'::date),('bc725a46-ef37-4219-9719-fe1e9b4a1cc8'::uuid,'2027-01-04'::date),('488c498d-37b9-4abc-8028-7201e37f3c29'::uuid,'2027-01-05'::date),('6722d501-3fb1-4cb1-84f8-3704239baaf9'::uuid,'2027-01-08'::date),('2060080e-da61-4dcb-bc16-79f2f4f6e6a0'::uuid,'2027-01-10'::date),('bd08d9f3-33e1-41a0-b0ef-ba02fde00eb0'::uuid,'2027-01-11'::date),('045be9ff-ea9c-4346-a40f-99de77f9413d'::uuid,'2027-01-12'::date),('3abdb8c5-b5ee-49eb-ab58-ae32c0891cf9'::uuid,'2027-01-13'::date),('e1a49e65-325b-4442-ac1c-b65ebbb22f82'::uuid,'2027-01-15'::date),('914d7157-5655-4e3b-a2b3-5aacbae2246c'::uuid,'2027-01-18'::date),('beba3748-75d8-4b00-b789-bc36e76aad75'::uuid,'2027-01-19'::date),('155389ea-91a6-41a0-bcd6-3693c06f428c'::uuid,'2027-01-21'::date),('2adf7ad6-5b93-4337-864a-711e0eb9c7d0'::uuid,'2027-01-22'::date),('398bee8c-606f-409f-8ec1-a4ecb8cd5ace'::uuid,'2027-01-26'::date),('b8fb5cd6-1a61-4e3d-a598-6b1212d687ea'::uuid,'2027-01-27'::date),('c0660e98-8625-4bfd-9a2a-568f2663a676'::uuid,'2027-01-28'::date),('d983757d-e21b-42f8-9a0f-e803c4267c3e'::uuid,'2027-01-31'::date),('cb826ab3-1d69-4c0b-b943-c5cd018766d4'::uuid,'2027-02-01'::date),('400b17e1-b201-48ed-ad03-e44cf6f2d271'::uuid,'2027-02-02'::date),('df7e0b00-dc9c-49b9-8f73-532a762e5973'::uuid,'2027-02-03'::date),('62d8d80b-b58b-48ac-a0a7-76b09d60746b'::uuid,'2027-02-04'::date),('87ae40c0-2664-4d72-a7f2-f3adf03d3617'::uuid,'2027-02-08'::date),('add4ca3b-1701-4b06-901c-0fa997809edc'::uuid,'2027-02-09'::date),('1059602c-e106-4d40-8cbe-0f579ee6775a'::uuid,'2027-02-10'::date),('62e69717-431c-4451-a10d-2e7b2a6cd2ff'::uuid,'2027-02-16'::date),('9c7c36bc-f99f-4b7e-804b-038c2f87bc32'::uuid,'2027-02-20'::date),('0cc72c94-50b0-4ef5-be86-7418b6126d14'::uuid,'2027-02-23'::date);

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
  brp.scheduled_date, pgd.day_label, pgd.session_slot,
  pgd.planned_distance_m, pgd.planned_distance_max_m, pgd.planned_duration_s, pgd.planned_duration_max_s,
  pgd.planned_pace_s_per_mi, pgd.planned_pace_max_s_per_mi, pgd.pace_reference,
  pgd.pace_percent_basis, pgd.pace_percent_min, pgd.pace_percent_max,
  pgd.planned_hr_bpm, pgd.planned_hr_max_bpm, pgd.planned_rpe, pgd.planned_rpe_max,
  pgd.notes, 'scheduled', null, pgd.id,
  coalesce(pgd.is_optional, false), pgd.alternative_text
from brady_repair_pm brp
join program_days pgd on pgd.id = brp.pm_program_day_id
where not exists (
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
  and sw.source_program_day_id in (select pm_program_day_id from brady_repair_pm);

insert into scheduled_workout_extras (
  scheduled_workout_id, extra_order, kind, overview, count, distance_m, duration_s, items
)
select sw.id, e.extra_order, e.kind, e.overview, e.count, e.distance_m, e.duration_s, e.items
from scheduled_workouts sw
join program_day_extras e on e.program_day_id = sw.source_program_day_id
where sw.athlete_id = '37669794-c073-4cd5-9f02-89e180d60df2'
  and sw.source_program_day_id in (select pm_program_day_id from brady_repair_pm);

commit;
