-- Follow-up to 20261209_training_week_plans_notes_update.sql, which only
-- covered Brady Eagar's and my own account's Peak-framework future week
-- plans. This repairs the same staleness for every other assigned
-- athlete/framework: Catherine Hutton (Canyon), Kaleab Azezew (Canyon),
-- and Max Zangan (Mesa) -- 18 future, non-custom rows each, 54 total,
-- confirmed via read-only enumeration to have zero notes_is_custom=true
-- rows among them before this runs.
--
-- Cutoff uses America/Phoenix, not the database's UTC current_date --
-- see 20261209b_brady_eagar_dec10_pm_timezone_repair.sql for why that
-- distinction matters.

begin;

create temp table custom_rows_snapshot_followup2 on commit drop as
select id, notes, updated_at from training_week_plans where coalesce(notes_is_custom, false) = true;

update training_week_plans wp
set notes = ppw.notes
from training_phases tp
join training_programs prog on prog.id = tp.source_program_id
join program_phase_weeks ppw on ppw.phase_definition_id = tp.source_program_phase_definition_id
where tp.athlete_id = wp.athlete_id
  and wp.week_start >= tp.start_date
  and wp.week_start <= tp.end_date
  and wp.week_start >= ((now() at time zone 'America/Phoenix')::date)
  and coalesce(wp.notes_is_custom, false) = false
  and ppw.week_number = (((wp.week_start - tp.start_date) / 7) + 1)
  and wp.notes is distinct from ppw.notes;

commit;
