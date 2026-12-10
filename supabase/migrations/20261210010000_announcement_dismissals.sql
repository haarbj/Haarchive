-- Account-level "have you seen this" state for in-app feature
-- announcements, starting with the Mental Training launch notification.
--
-- One row per (user, announcement), not a notification fanned out per
-- user at send time: there's nothing to send, the announcement itself is
-- a single hardcoded record in app code (src/lib/announcements.ts), and
-- this table only ever records a user's own interaction with it. Keyed by
-- a stable text `announcement_key` (not a foreign key into any
-- announcements table, since there isn't one) -- same reasoning as
-- mental_routine_assignments.routine_key or coach_guidance_dismissals.
-- finding_key: hand-authored content lives in TS, not rows.
--
-- seen_at and dismissed_at are deliberately separate columns, not one
-- "acknowledged_at": seen_at records that the banner was shown (set the
-- first time a session loads it), dismissed_at records the user
-- explicitly closing it or clicking through to the release page. Only
-- dismissed_at gates whether the banner shows again -- see
-- announcement-actions.ts.
--
-- Deny-all RLS, zero grants to anon/authenticated, service-role Server
-- Actions only -- matching every mental_* table from the Mental Training
-- migrations (20261205010000 and after), not coach_guidance_dismissals'
-- authenticated-role policy (that one is coach-only and athlete-invisible
-- by design; this one is a plain per-user record with no such asymmetry,
-- so there's no policy shape worth hand-writing when deny-all + a
-- service-role action is already the established, simpler pattern here).
create table public.announcement_dismissals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  announcement_key text not null,
  seen_at timestamptz,
  dismissed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, announcement_key)
);
create index idx_announcement_dismissals_user on public.announcement_dismissals (user_id);

alter table public.announcement_dismissals enable row level security;
revoke all on public.announcement_dismissals from anon, authenticated;
