-- New Supabase projects may not grant Data API roles table access by default.
-- Table privileges and RLS are both required; RLS continues to scope every row.
begin;

grant usage on schema public to authenticated;
grant select on table
  public.profiles, public.onboarding_submissions, public.program_cycles,
  public.program_templates, public.program_weeks, public.workouts,
  public.workout_exercises, public.exercise_logs, public.weekly_checkins,
  public.progress_photos, public.xp_ledger, public.titles,
  public.hunter_titles, public.coach_internal_notes
to authenticated;

grant update on table public.profiles to authenticated;
grant insert, update on table
  public.onboarding_submissions, public.weekly_checkins, public.progress_photos
to authenticated;
grant insert, update, delete on table
  public.program_cycles, public.program_templates, public.program_weeks,
  public.workouts, public.workout_exercises, public.exercise_logs,
  public.titles, public.coach_internal_notes
to authenticated;

-- These records are written exclusively by trusted SECURITY DEFINER RPCs.
revoke insert, update, delete on table public.xp_ledger, public.hunter_titles from authenticated;

commit;
