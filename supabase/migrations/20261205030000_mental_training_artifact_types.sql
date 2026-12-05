-- Prompt 4: two new artifact_type values on the existing
-- mental_athlete_artifacts table (no new table, no RLS change -- that
-- table is already deny-all, same as every other mental-training table).
--
-- 'purpose_sitting' backs the three resumable Goal Setting sittings
-- (Priority 2): each sitting is its own row, distinguished by
-- context_label ('1', '2', or '3'), found-then-updated-or-inserted the
-- same way savePurposeStatement already handles its own singleton row
-- (application-level upsert, not a DB uniqueness constraint -- see that
-- function's own comment on why a partial unique index can't be an ON
-- CONFLICT target). The FINAL Statement of Purpose stays exactly the
-- existing 'purpose_statement' type, unchanged, in the same place: this
-- migration does not touch it or its own unique index.
--
-- 'if_then_plan' backs Thought Regulation & If-Then Planning's new
-- trackable action (Priority 1): an athlete's own if-then plan for a
-- specific situation. Allows more than one row per athlete, same as
-- cue_words/segment_strategy (a plan is written per situation, not
-- overwritten).
--
-- Postgres can't ALTER a CHECK constraint's value list in place; the
-- standard pattern is drop-and-recreate with the same name. This is
-- still additive in effect: every existing row's artifact_type value
-- remains valid under the new, wider constraint, and no column, index,
-- or row is dropped.
alter table public.mental_athlete_artifacts
  drop constraint mental_athlete_artifacts_artifact_type_check;

alter table public.mental_athlete_artifacts
  add constraint mental_athlete_artifacts_artifact_type_check
  check (artifact_type in ('purpose_statement', 'cue_words', 'segment_strategy', 'purpose_sitting', 'if_then_plan'));
