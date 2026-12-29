-- 18 Powerlifting - "THE SYSTEM" Coaching Platform
-- Reference Seed Script (run in Supabase SQL Editor after creating Auth users via Dashboard/Sign-up)
--
-- 1. Promote your first Head Coach account:
--    update public.profiles
--    set role = 'head_coach', onboarding_status = 'approved'
--    where id = '<HEAD_COACH_AUTH_UUID>';
--
-- 2. Optional: Promote an Assistant Coach account:
--    update public.profiles
--    set role = 'assistant_coach', onboarding_status = 'approved'
--    where id = '<ASSISTANT_COACH_AUTH_UUID>';
--
-- 3. Optional: Seed a realistic 3-week progression + check-ins + PRs for an approved Hunter UUID:
--    Replace <HUNTER_UUID> and <COACH_UUID> below before running.
/*
do $$
declare
  v_hunter uuid := '<HUNTER_UUID>';
  v_coach uuid := '<COACH_UUID>';
  v_cycle uuid;
  v_w1 uuid;
  v_w2 uuid;
  v_wk uuid;
  v_ex uuid;
begin
  select id into v_cycle from public.program_cycles where hunter_id = v_hunter and status = 'active' limit 1;
  if v_cycle is null then
    raise exception 'Approve the hunter first via coach_approve_awakening or Coach Dashboard';
  end if;

  -- Sample check-ins for Week 1 & Week 2
  insert into public.weekly_checkins (
    hunter_id, cycle_id, week_number, sleep_score, stress_score, fatigue_score, soreness_score,
    overall_health_score, bodyweight_kg, notes
  ) values
    (v_hunter, v_cycle, 1, 8, 8, 8, 8, 80.0, 74.8, 'Tuần 1 làm quen volume, ngủ tốt.'),
    (v_hunter, v_cycle, 2, 9, 8, 8, 9, 85.0, 74.4, 'Hồi phục rất tốt, lực đẩy bench ổn định.')
  on conflict (cycle_id, week_number) do nothing;

  -- Mark Week 1 published & completed sample workout
  update public.program_weeks set status = 'published', published_at = now()
  where cycle_id = v_cycle and week_number = 1
  returning id into v_w1;

  insert into public.coach_internal_notes (hunter_id, program_week_id, author_id, zalo_form_check_reminded, zalo_reminded_at, note)
  values (v_hunter, v_w1, v_coach, true, now(), 'Đã nhắc gửi video Squat & Bench qua Zalo');
end $$;
*/
